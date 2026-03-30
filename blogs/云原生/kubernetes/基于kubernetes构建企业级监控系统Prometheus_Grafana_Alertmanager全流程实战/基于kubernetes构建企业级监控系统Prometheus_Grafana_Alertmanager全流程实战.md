---
title: 基于kubernetes构建企业级监控系统Prometheus_Grafana_Alertmanager全流程实战
date: 2026/3/27
tags:
  - Grafana
  - Prometheus
  - Alertmanager
  - 企业级监控
  - 云原生
categories:
 - kubernetes
---



# 基于kubernetes构建企业级监控系统Prometheus_Grafana_Alertmanager全流程实战

**注释：本文只讲述如何搭建，如需要了解Prometheus自定义指标、自定义告警规则及自定义grafana仪表板，请点点关注，等待后续文章。**

在云原生与微服务架构普及的今天，企业级应用面临着节点繁多、服务复杂、故障不可预测等挑战，一套高效、稳定、可扩展的监控告警系统，成为保障业务连续性的核心支撑。Prometheus 负责指标采集与存储，Grafana 负责可视化展示，Alertmanager 负责告警分发与处理，三者协同构建起企业级全链路监控体系，覆盖从基础设施到业务应用的全维度监控需求。本文将从架构设计、组件部署、核心配置、实战优化四个维度，详细讲解如何搭建一套生产可用的 Prometheus+Grafana+Alertmanager 监控系统。

## 一、企业级监控系统核心架构解析

Prometheus+Grafana+Alertmanager 三者各司其职、协同工作，构成“采集-存储-可视化-告警”的闭环链路，结合节点采集器（node-exporter）、容器采集器（cAdvisor）、资源状态采集器（kube-state-metrics）等组件，实现企业级监控的全面覆盖。

### 核心组件角色定位

一套企业级监控系统，核心是“数据采集准确、可视化清晰、告警及时有效”，三个核心组件的角色的定位如下，缺一不可：

- **Prometheus（普罗米修斯）**：监控系统的“核心大脑”，负责指标的采集、存储、查询与规则计算。支持多种采集方式（静态配置、服务发现），采用时序数据库存储指标数据，通过 PromQL 语言实现灵活的指标查询，同时支持自定义告警规则，触发告警后推送至 Alertmanager。
- **Grafana（格拉法纳）**：监控系统的“可视化窗口”，专注于指标可视化展示。支持接入 Prometheus 等多种数据源，提供丰富的仪表盘（Dashboard）模板，可自定义图表样式，直观呈现监控指标的变化趋势，帮助运维人员快速定位问题。
- **Alertmanager（告警管理器）**：监控系统的“告警中枢”，负责接收 Prometheus 推送的告警信息，进行去重、分组、路由，最终将告警分发至邮件、企业微信、钉钉等指定渠道，同时支持告警抑制、静默等高级功能，避免告警风暴。

### 企业级监控架构

核心链路：     监控目标（服务器/容器/应用/K8s 组件）→ 采集器（node-exporter/cAdvisor/kube-state-metrics）→ Prometheus（采集+存储+规则计算）→ 双向联动（Grafana 可视化查询 + Alertmanager 告警分发）→ 运维人员（接收告警+查看仪表盘）

![image-20260321150129868](./img/image-20260321150129868.png)

补充说明：企业级场景中，还需考虑 Prometheus 高可用（主从复制）、数据持久化（PV/PVC）、指标分片（联邦部署），避免单点故障和数据丢失。

### 企业级监控核心需求适配

与个人测试环境不同，企业级监控需满足以下核心需求，也是本文实战的重点方向：

- 高可用：无单点故障，Prometheus、Alertmanager 支持多实例部署，数据持久化存储。
- 全覆盖：监控范围涵盖基础设施（服务器、网络）、容器集群（K8s）、业务应用（接口、QPS、错误率）。
- 可扩展：支持新增监控目标、新增告警渠道，适配业务规模增长。
- 低侵入：采集器部署不影响业务运行，指标采集频率可灵活调整。
- 易运维：配置简洁、可视化清晰，告警精准，减少无效告警干扰。

## 二、Prometheus部署

### 什么是Prometheus？

> [Prometheus ](https://github.com/prometheus)是一款开源系统监控和告警工具包，最初由 [SoundCloud ](https://soundcloud.com/)开发。自 2012 年诞生以来，众多公司和组织都采用了 Prometheus，该项目拥有非常活跃的开发者和用户[社区](https://prometheus.io/community/)。如今，它已成为一个独立的开源项目，独立于任何公司进行维护。为了强调这一点，并明确项目的治理结构，Prometheus 于 2016 年加入了 [云原生计算基金会 ( CNCF)，成为继 ](https://cncf.io/)[Kubernetes ](http://kubernetes.io/)之后第二个加入该基金会的项目。
>
> Prometheus 将其指标收集并存储为时间序列数据，即指标信息与其记录的时间戳一起存储，以及称为标签的可选键值对。

### 环境配置

#### 安装nfs文件服务

> 用于共享容器数据，实现持久化数据，生产环境来说这是要有一台专门用于持久化的服务器组成，但是这属于测试环境就直接使用master主机进行安装演示。

安装服务nfs

```bash
[root@master ~]# yum -y install rpcbind nfs-utils
```

创建共享文件夹并是提权

```bash
[root@master ~]# mkdir /opt/data/share/ -p
[root@master ~]# chmod 775 /opt/data/share/
```

修改配置文件

```bash
[root@master ~]# vim /etc/exports
```

```exports
/opt/datai/share/ *(rw,no_root_squash,no_all_squash,sync)
```

> 这行代码的意思是把共享目录/opt/datai/share/共享给*这个客户端ip ，后面括号里的内容是权限参数，其中：
>
> *代表任何ip 可以写成网段或者网址。
>
> rw 表示设置目录可读写。
>
> sync 表示数据会同步写入到内存和硬盘中，相反 rsync 表示数据会先暂存于内存中，而非直接写入到硬盘中。
>
> no_root_squash NFS客户端连接服务端时如果使用的是root的话，那么对服务端分享的目录来说，也拥有root权限。
>
> no_all_squash 不论NFS客户端连接服务端时使用什么用户，对服务端分享的目录来说都不会拥有匿名用户权限。

重新加载配置文件

```bash
[root@master ~]# exportfs -r
```

启动rpcbind和nfs服务

```bash
[root@master ~]# systemctl enable rpcbind --now
[root@master ~]# systemctl enable nfs-server --now
```

查看可挂载目录

```bash
[root@master ~]# showmount -e localhost
Export list for localhost:
/opt/data/share *
```

### 安装Prometheus

#### 部署Prometheus server

##### 创建Prometheus目录

> data用于持久化容器中的数据

```bash
[root@master ~]# cd prometheus/server
[root@master ~]# cd prometheus/server
[root@master server]# mkdir /opt/data/share/prometheus/data -p
```

##### 创建Prometheus命名空间

```bash
[root@master server]# kubectl create namespace monitor
namespace/monitor created
```

##### 创建sa账号

```bash
[root@master server]# kubectl create sa -n monitor monitor
serviceaccount/monitor created
```

##### 把sa账号monitor通过clusterrolebing绑定到clusterrole上

```bash
[root@master server]# kubectl create clusterrolebinding monitor-clusterrolebinding -n monitor --clusterrole=cluster-admin  --serviceaccount=monitor:monitor
clusterrolebinding.rbac.authorization.k8s.io/monitor-clusterrolebinding created
```

##### 创建configmap存储卷存放prometheus配置信息

> - 获取node节点数据
> - 监控apiserver

```bash
[root@master server]# vim prometheus-cfg.yaml
```

`prometheus-cfg.yaml`

```yaml
---
kind: ConfigMap
apiVersion: v1
metadata:
  labels:
    app: prometheus
  name: prometheus-config
  namespace: monitor
data:
  prometheus.yml: |
    global:
      scrape_interval: 15s      # 数据采集时间间隔
      scrape_timeout: 10s       # 数据采集超时时间
      evaluation_interval: 1m
    scrape_configs:             # scrape_configs：配置数据源，称为target，每个target用job_name命名。又分为静态配置和服务发现
    - job_name: 'kubernetes-node'
      kubernetes_sd_configs:    # 使用k8s的服务发现
      - role: node              # 使用node角色，它使用默认的kubelet提供的http端口来发现集群中每个node节点。
      relabel_configs:          # 重新标记
      - source_labels: [__address__] # 配置的原始标签，匹配地址
        regex: '(.*):10250'          # 匹配带有10250端口的ip:10250
        replacement: '${1}:9100'     # 匹配到的ip:10250的ip保留替换成${1}
        target_label: __address__    # 新生成的地址
        action: replace
      - action: labelmap             # 匹配到下面正则表达式的标签会被保留
        regex: __meta_kubernetes_node_label_(.+)
    - job_name: 'kubernetes-node-cadvisor' 
      kubernetes_sd_configs:         # 抓取cAdvisor数据，是获取kubelet上/metrics/cadvisor接口数据来获取容器的资源使用情况
      - role:  node
      scheme: https
      tls_config:
        ca_file: /var/run/secrets/kubernetes.io/serviceaccount/ca.crt
      bearer_token_file: /var/run/secrets/kubernetes.io/serviceaccount/token
      relabel_configs:
      - action: labelmap
        regex: __meta_kubernetes_node_label_(.+)
      - target_label: __address__
        replacement: kubernetes.default.svc:443
      - source_labels: [__meta_kubernetes_node_name]
        regex: (.+)
        target_label: __metrics_path__
        replacement: /api/v1/nodes/${1}/proxy/metrics/cadvisor
    - job_name: 'kubernetes-apiserver'   # apiserver 监控
      kubernetes_sd_configs:
      - role: endpoints
      scheme: https
      tls_config:
        ca_file: /var/run/secrets/kubernetes.io/serviceaccount/ca.crt
      bearer_token_file: /var/run/secrets/kubernetes.io/serviceaccount/token
      relabel_configs:
      - source_labels: [__meta_kubernetes_namespace, __meta_kubernetes_service_name, __meta_kubernetes_endpoint_port_name]
        action: keep
        regex: default;kubernetes;https  # 正则匹配到的默认空间下的service名字是kubernetes，协议是https的endpoint类型保留下来
    - job_name: 'kubernetes-service-endpoints'
      kubernetes_sd_configs:
      - role: endpoints
      relabel_configs:
      - source_labels: [__meta_kubernetes_service_annotation_prometheus_io_scrape]
        action: keep
        regex: true
      - source_labels: [__meta_kubernetes_service_annotation_prometheus_io_scheme]
        action: replace
        target_label: __scheme__
        regex: (https?)
      - source_labels: [__meta_kubernetes_service_annotation_prometheus_io_path]
        action: replace
        target_label: __metrics_path__
        regex: (.+)
      - source_labels: [__address__, __meta_kubernetes_service_annotation_prometheus_io_port]
        action: replace
        target_label: __address__
        regex: ([^:]+)(?::\d+)?;(\d+)
        replacement: $1:$2
      - action: labelmap
        regex: __meta_kubernetes_service_label_(.+)
      - source_labels: [__meta_kubernetes_namespace]
        action: replace
        target_label: kubernetes_namespace
      - source_labels: [__meta_kubernetes_service_name]
        action: replace
        target_label: kubernetes_name 
```

创建并查看是否创建成功

```bash
[root@master server]# kubectl apply -f prometheus-cfg.yaml
configmap/prometheus-config created
[root@master server]# kubectl get ConfigMap  -n  monitor
NAME                DATA   AGE
kube-root-ca.crt    1      7m8s
prometheus-config   1      9s
```

##### 通过deployment部署prometheus

```bash
[root@master server]# vim prometheus-deployment.yaml
```

`prometheus-deployment.yaml`

```yaml
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: prometheus-server
  namespace: monitor
  labels:
    app: prometheus
spec:
  replicas: 1
  selector:
    matchLabels:
      app: prometheus
      component: server
  template:
    metadata:
      labels:
        app: prometheus
        component: server
      annotations:
        prometheus.io/scrape: 'false'
    spec:
      serviceAccountName: monitor
      containers:
      - name: prometheus
        image: prom/prometheus
        imagePullPolicy: IfNotPresent
        command:
          - prometheus
          - --config.file=/etc/prometheus/prometheus.yml
          - --storage.tsdb.path=/prometheus
          - --web.enable-lifecycle
        ports:
        - containerPort: 9090
          protocol: TCP
        volumeMounts:
        - mountPath: /etc/prometheus
          name: prometheus-config
        - mountPath: /prometheus/
          name: prometheus-storage-volume
      volumes:
        - name: prometheus-config
          configMap:
            name: prometheus-config
        - name: prometheus-storage-volume
          nfs:
            server: 192.168.54.10
            path: /opt/data/share/prometheus/data

```

执行部署

```bash
[root@master server]# kubectl apply -f prometheus-deployment.yaml
deployment.apps/prometheus-server created
[root@master server]# kubectl get pods  -n  monitor
NAME                                READY   STATUS              RESTARTS   AGE
prometheus-server-b48b6ddb4-zph7l   0/1     ContainerCreating   0          3s
```

##### prometheus pod创建service

```bash
[root@master server]# vim prometheus-service.yaml
```

`prometheus-service.yaml`

```yaml
apiVersion: v1
kind: Service
metadata:
  name: prometheus-svc
  namespace: monitor
  labels:
    app: prometheus
spec:
  type: NodePort
  ports:
    - port: 9090
      targetPort: 9090
      protocol: TCP
  selector:
    app: prometheus
    component: server

```

创建部署

```bash
[root@master server]# kubectl apply -f prometheus-service.yaml
service/prometheus-svc created
[root@master server]# kubectl get svc -n monitor
NAME             TYPE       CLUSTER-IP      EXTERNAL-IP   PORT(S)          AGE
prometheus-svc   NodePort   172.16.32.126   <none>        9090:30041/TCP   9s
```

##### 测试WEB UI

访问地址http://10.0.54.10:30041/query     主机ip:NodePort端口

![image-20260321165622054](./img/image-20260321165622054.png)

#### Exporter

##### 什么是Ex5porter

> Exporter是Prometheus的指标数据收集组件。它负责从目标Jobs收集数据，并把收集到的数据转换为Prometheus支持的时序数据格式。 和传统的指标数据收集组件不同的是，他只负责收集，并不向Server端发送数据，而是等待Prometheus Server 主动抓取
> 

##### 部署Node exporter

编写DaemonDet

```bash
root@master node_exporter]# vim node_exporter.yaml
[root@master node_exporter]# kubectl apply -f node_exporter.yaml
daemonset.apps/node-exporter created
```

`node_exporter.yaml`

```yaml
apiVersion: apps/v1
kind: DaemonSet
metadata:
  name: node-exporter
  namespace: monitor
  labels:
    name: node-exporter
spec:
  selector:
    matchLabels:
     name: node-exporter
  template:
    metadata:
      labels:
        name: node-exporter
    spec:
      hostPID: true      # 使用主机的PID
      hostIPC: true      # 使用主机的IPC
      hostNetwork: true  # 使用主机的网络
      containers:
      - name: node-exporter
        image: prom/node-exporter
        ports:
        - containerPort: 9100
        resources:
          requests:
            cpu: 0.15
        securityContext:
          privileged: true
        args:
        - --path.procfs
        - /host/proc
        - --path.sysfs
        - /host/sys
        - --collector.filesystem.ignored-mount-points
        - '"^/(sys|proc|dev|host|etc)($|/)"'
        volumeMounts:
        - name: dev
          mountPath: /host/dev
        - name: proc
          mountPath: /host/proc
        - name: sys
          mountPath: /host/sys
        - name: rootfs
          mountPath: /rootfs
      tolerations:
      - key: "node-role.kubernetes.io/control-plane"
        operator: "Exists"
        effect: "NoSchedule"
      volumes:
        - name: proc
          hostPath:
            path: /proc
        - name: dev
          hostPath:
            path: /dev
        - name: sys
          hostPath:
            path: /sys
        - name: rootfs
          hostPath:
            path: /

```



创建部署

```bash
[root@master node_exporter]# kubectl get pod -n monitor -owide
NAME                                 READY   STATUS    RESTARTS   AGE   IP              NODE     NOMINATED NODE   READINESS GATES
node-exporter-n6hdx                  1/1     Running   0          17h   192.168.54.22   node2    <none>           <none>
node-exporter-nksxp                  1/1     Running   0          17h   192.168.54.21   node1    <none>           <none>
node-exporter-rt9dh                  1/1     Running   0          17h   192.168.54.10   master   <none>           <none>
prometheus-server-5d755877d8-6zvn7   1/1     Running   0          17h   172.16.10.90    node2    <none>           <none>
```

检查是否部署成功

![image-20260322110309242](./img/image-20260322110309242.png)

## 三、配置报警Alertmanager

> Prometheus 的告警机制分为两部分。Prometheus 服务器中的告警规则会将告警发送到告警管理器。[Alertmanager](https://prometheus.io/docs/alerting/latest/alertmanager/) 随后管理这些告警，包括静默、抑制、聚合以及通过电子邮件、值班通知系统和聊天平台等方式发送通知。

### 什么是Alertmanager？

> Alertmanager处理由客户端应用程序（例如 Prometheus 服务器）发送的警报。它负责对警报进行去重、分组，并将其路由到正确的接收集成，例如电子邮件、PagerDuty 或 OpsGenie。它还负责警报的静默和抑制。

### 安装Alertmanager

创建配置文件

编写alertmanager 配置文件ConfigMap

```bash
[root@master prometheus]# mkdir alertmanager
[root@master prometheus]# cd alertmanager/
[root@master alertmanager]# vim alertmanager-cfg.yaml
```

`alertmanager-cfg.yaml`

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: alert-config
  namespace: monitor
data:
  config.yml: |-
    global:
      # 当alertmanager持续多长时间未接收到告警后标记告警状态为 resolved
      resolve_timeout: 5m
      # 配置邮件发送信息
      smtp_smarthost: 'smtp.126.com:25'
      smtp_from: 'test@126.com'   # 替换成自己的邮箱
      smtp_auth_username: 'test@126.com' # 替换成自己的邮箱
      smtp_auth_password: 'DHUGddddeDTqYquP' # 这个地方请注意不是邮箱密码，需要在设置-pop/imap -enable pop3/imap 然后新增一个授权密码，# 复制这个密码保存好，填到这里
      smtp_hello: '126.com'
      smtp_require_tls: false
    # 所有报警信息进入后的根路由，用来设置报警的分发策略
    route:
      # 这里的标签列表是接收到报警信息后的重新分组标签，例如，接收到的报警信息里面有许多具有 cluster=A 和 alertname=LatncyHigh 这样的标签的报警信息将会批量被聚合到一个分组里面
      group_by: ['alertname', 'cluster','instance']
      # 当一个新的报警分组被创建后，需要等待至少 group_wait 时间来初始化通知，这种方式可以确保您能有足够的时间为同一分组来获取多个警报，然后一起触发这个报警信息。
      group_wait: 30s

      # 相同的group之间发送告警通知的时间间隔
      group_interval: 30s

      # 如果一个报警信息已经发送成功了，等待 repeat_interval 时间来重新发送他们，不同类型告警发送频率需要具体配置
      repeat_interval: 1h

      # 默认的receiver：如果一个报警没有被一个route匹配，则发送给默认的接收器
      receiver: default

      # 上面所有的属性都由所有子路由继承，并且可以在每个子路由上进行覆盖。
      routes:
      - receiver: email
        group_wait: 10s
        match:
          team: node
    receivers:
    - name: 'default'
      email_configs:
      - to: 'test@qq.com'
        send_resolved: true  # 接受告警恢复的通知
    - name: 'email'
      email_configs:
      - to: 'test1@126.com'
        send_resolved: true
```

创建部署

```bash
[root@master alertmanager]# kubectl apply -f alertmanager-cfg.yaml
configmap/alert-config created
[root@master alertmanager]# kubectl get configmap -n monitor
NAME                DATA   AGE
alert-config        1      3h49m
kube-root-ca.crt    1      24h
prometheus-config   1      24h
```

通过deployment部署

编写deployment文件

```bash
[root@master alertmanager]# vim alertmanager-deployment.yaml
```

`alertmanager-deployment.yaml`

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: alertmanager
  namespace: monitor
  labels:
    app: alertmanager
spec:
  selector:
    matchLabels:
      app: alertmanager
  template:
    metadata:
      labels:
        app: alertmanager
    spec:
      containers:
      - name: alertmanager
        image: prom/alertmanager
        imagePullPolicy: IfNotPresent
        args:
        - "--config.file=/etc/alertmanager/config.yml"
        ports:
        - containerPort: 9093
          name: http
        volumeMounts:
        - mountPath: "/etc/alertmanager"
          name: alertcfg
        resources:
          requests:
            cpu: 100m
            memory: 256Mi
          limits:
            cpu: 100m
            memory: 256Mi
      volumes:
      - name: alertcfg
        configMap:
          name: alert-config
```

创建部署

```bash
[root@master alertmanager]# kubectl apply -f alertmanager-deployment.yaml
deployment.apps/alertmanager created
[root@master alertmanager]# kubectl get pod -n monitor -owide
NAME                                 READY   STATUS    RESTARTS   AGE     IP              NODE     NOMINATED NODE   READINESS GATES
alertmanager-f58d45d5f-chzhb         1/1     Running   0          2m55s   172.16.10.93    node2    <none>           <none>
node-exporter-n6hdx                  1/1     Running   0          22h     192.168.54.22   node2    <none>           <none>
node-exporter-nksxp                  1/1     Running   0          22h     192.168.54.21   node1    <none>           <none>
node-exporter-rt9dh                  1/1     Running   0          22h     192.168.54.10   master   <none>           <none>
prometheus-server-5d755877d8-6zvn7   1/1     Running   0          22h     172.16.10.90    node2    <none>           <none>

```

创建service

编写service文件

```bash
[root@master alertmanager]# vim alertmanager-svc.yaml
```

`alertmanager-svc.yaml`

```yaml
apiVersion: v1
kind: Service
metadata:
  name: alertmanager-svc
  namespace: monitor
  labels:
    app: alertmanager-svc
spec:
  selector:
    app: alertmanager
  type: NodePort
  ports:
    - name: web
      port: 9093
      targetPort: http
```

创建部署

```bash
[root@master alertmanager]# kubectl apply -f alertmanager-svc.yaml
service/alertmanager-svc created
[root@master alertmanager]# kubectl get svc -n monitor
NAME               TYPE       CLUSTER-IP      EXTERNAL-IP   PORT(S)          AGE
alertmanager-svc   NodePort   172.16.32.84    <none>        9093:31500/TCP   8s
prometheus-svc     NodePort   172.16.32.126   <none>        9090:30041/TCP   24h
```

通过ui访问alertmanage

访问web

http://192.168.54.10:31500/

![image-20260322161251953](./img/image-20260322161251953.png)

查看alertmanager状态

![image-20260322161340810](./img/image-20260322161340810.png)

### Prometheus配置alertmanager

修改prometheus-cfg.yaml

```bash
[root@master alertmanager]# cd ../server
[root@master server]# vim prometheus-cfg.yaml
```

`prometheus-cfg.yaml`

```bash
  prometheus.yml: |
    alerting:
      alertmanagers:
      - static_configs:
        - targets: ["alertmanager-svc:9093"]
    rule_files:
    - /etc/prometheus/rules.yml
    global:
      scrape_interval: 15s
      scrape_timeout: 10s
      evaluation_interval: 1m
.....

  rules.yml: |
    groups:
    - name: test-node-mem
      rules:
      - alert: NodeMemoryUsage
        expr: (node_memory_MemTotal_bytes - (node_memory_MemFree_bytes + node_memory_Buffers_bytes + node_memory_Cached_bytes)) / node_memory_MemTotal_bytes * 100 > 20
        for: 2m
        labels:
          team: node
        annotations:
          summary: "{   { $labels.instance }}: High Memory usage detected"
          description: "{   { $labels.instance }}: Memory usage is above 20% (current value is: {{ $value }}"

```

更新配置文件

> http://10.0.54.10:30041为prometheus访问地址

```bash
[root@master server]# kubectl apply -f prometheus-cfg.yaml
[root@master server]# curl -X POST http://10.0.54.10:30041/-/reload
```

测试

可以看到已经连接到了alertmanager

![image-20260322175332935](./img/image-20260322175332935.png)

可以看到已经读取到了告警规则

> 由于是测试所以阈值设置的比较低，可以看到已经告警了

![image-20260322164538046](./img/image-20260322164538046.png)

进入alertmanager web页面可以看到告警已经被alertmanager检测到

![image-20260322175449892](./img/image-20260322175449892.png)

回到邮箱就能看到邮件已经发出去了

![image-20260322175601488](./img/image-20260322175601488.png)



## 四、对接Grafana可视化工具

### 什么是Grafana？

> **Grafana** 是一个开源的可视化和监控工具，广泛用于数据分析和系统监控。它支持连接多个数据源，实时展示数据，并允许用户创建交互式的仪表板。Grafana 常用于以下场景：
>
> - **数据可视化**：通过图表和仪表板展示实时数据。
> - **多数据源支持**：可以与 Prometheus、InfluxDB 等多种数据源集成。
> - **警报功能**：设置监控指标的警报，及时通知用户。
> - **易于安装和配置**：提供详细的安装教程和配置指南，帮助用户快速上手。
>   Grafana 是一个强大的工具，适合企业级服务监控和数据分析

### 安装grafana

创建grafana文件夹

```bash
[root@master server]# cd ../
[root@master prometheus]# mkdir grafana
[root@master prometheus]# cd grafana/
[root@master grafana]# mkdir /opt/data/share/grafana
[root@master grafana]# chmod -R 777  /opt/data/share/grafana
```



创建grafana清单

```bash
[root@master grafana]# vim grafana.yaml
```

`grafana.yaml`

```yaml
---
apiVersion: apps/v1
kind: Deployment
metadata:
  labels:
    app: grafana
  name: grafana
  namespace: monitor
spec:
  selector:
    matchLabels:
      app: grafana
  template:
    metadata:
      labels:
        app: grafana
    spec:
      securityContext:
        fsGroup: 472
        supplementalGroups:
          - 0
      containers:
        - name: grafana
          image: grafana/grafana:latest
          imagePullPolicy: IfNotPresent
          ports:
            - containerPort: 3000
              name: http-grafana
              protocol: TCP
          readinessProbe:
            failureThreshold: 3
            httpGet:
              path: /robots.txt
              port: 3000
              scheme: HTTP
            initialDelaySeconds: 10
            periodSeconds: 30
            successThreshold: 1
            timeoutSeconds: 2
          livenessProbe:
            failureThreshold: 3
            initialDelaySeconds: 30
            periodSeconds: 10
            successThreshold: 1
            tcpSocket:
              port: 3000
            timeoutSeconds: 1
          resources:
            requests:
              cpu: 250m
              memory: 750Mi
          volumeMounts:
            - mountPath: /var/lib/grafana
              name: grafana-nfs
      volumes:
        - name: grafana-nfs
          nfs:
            server: 192.168.54.10
            path: /opt/data/share/grafana
---
apiVersion: v1
kind: Service
metadata:
  name: grafana
  namespace: monitor
spec:
  ports:
    - port: 3000
      protocol: TCP
      targetPort: http-grafana
  type: NodePort
  selector:
    app: grafana
  sessionAffinity: None
```

部署grafana

```bash
[root@master grafana]# kubectl apply -f grafana.yaml
deployment.apps/grafana create
service/grafana create
[root@master grafana]# kubectl get -f grafana.yaml
NAME                      READY   UP-TO-DATE   AVAILABLE   AGE
deployment.apps/grafana   1/1     1            1           19m

NAME              TYPE       CLUSTER-IP     EXTERNAL-IP   PORT(S)          AGE
service/grafana   NodePort   172.16.32.58   <none>        3000:32722/TCP   19m
```

访问web ui

> http://192.168.54.10:32722/login   其中32722为service的nodeport端口
>
> grafana 默认账号密码为admin

![image-20260326164632189](./img/image-20260326164632189.png)

至此grafana就安装完毕

![image-20260326164859033](./img/image-20260326164859033.png)

修改grafana默认语言为中文

点击头像

![image-20260326165410314](./img/image-20260326165410314.png)

点击Profile

![image-20260326165433445](./img/image-20260326165433445.png)

**Preferences** 区域找到 **Language** 选项

![image-20260326165514615](./img/image-20260326165514615.png)

选择中文简体

![image-20260326165546893](./img/image-20260326165546893.png)

保存配置

![image-20260326165602528](./img/image-20260326165602528.png)

修改语言成功

![image-20260326165627748](./img/image-20260326165627748.png)



### 接入Prometheus数据源

点击添加数据源

![image-20260326165700823](./img/image-20260326165700823.png)

选择普罗米修斯

![image-20260326165719394](./img/image-20260326165719394.png)



![image-20260326170007033](./img/image-20260326170007033.png)

往下滑找到保存并测试并点击

![image-20260326170032757](./img/image-20260326170032757.png)

点击这个

![image-20260326170548313](./img/image-20260326170548313.png)

即可看到Prometheus的每个指标的数据

![image-20260326170617816](./img/image-20260326170617816.png)

### 添加可视化仪表板

> 仪表板可以自定义也可以直接导入官网的
>
> https://grafana.com/grafana/dashboards/
>
> 

我找了款官方的仪表板

![image-20260326171241324](./img/image-20260326171241324.png)

复制仪表板ID

> 也可以直接下载json，便于只有内网的环境使用

![image-20260326171255862](./img/image-20260326171255862.png)

点击仪表板并点击导入仪表板

![image-20260326171349756](./img/image-20260326171349756.png)

将ID复制到输入框中并点击加载

![image-20260326171529223](./img/image-20260326171529223.png)

等几秒钟就加载成功，点击Import导入

![image-20260326171617654](./img/image-20260326171617654.png)

即可看到仪表板导入成功

![image-20260326171643612](./img/image-20260326171643612.png)

上面这里可以对节点进行筛选

![image-20260326171849219](./img/image-20260326171849219.png)

## 五、Prometheus监控kubernetes

### 什么是 kube-state-metrics？

`kube-state-metrics`（简称 KSM）是**官方专为 Kubernetes 设计的 metrics 指标暴露服务**，它的核心作用是：**实时监听 Kubernetes 集群内所有资源对象的状态，将资源元数据、运行状态、配置信息转换为 Prometheus 可采集的标准指标（metrics）**。

简单理解：

- `kube-state-metrics` = **K8s 集群的 "状态播报员"**
- 它不采集 CPU / 内存 / 网络等**性能指标**（这是 cAdvisor、node-exporter 的工作）
- 它只采集**资源状态指标**：Pod 运行状态、Deployment 副本数、Service 配置、PVC 绑定状态、节点状态等

### kube-state-metrics 核心定位与作用

#### 核心监控范围

`kube-state-metrics` 监控 Kubernetes **所有核心资源对象**，包括：

- 工作负载：Pod、Deployment、StatefulSet、DaemonSet、Job、CronJob
- 网络资源：Service、Ingress、Endpoint
- 存储资源：PV、PVC、StorageClass
- 配置与安全：ConfigMap、Secret、ServiceAccount
- 集群资源：Node、Namespace、ResourceQuota

#### 核心价值（为什么必须用它？）

1. **补全监控盲区**：Prometheus 无法直接获取 K8s 资源状态，KSM 提供了唯一标准数据源
2. **支撑告警与可视化**：实现「Pod 异常重启、副本数不足、PVC 未绑定、节点不健康」等关键告警
3. **标准化指标**：遵循 Prometheus 指标规范，兼容所有 Grafana K8s 监控面板
4. **无侵入部署**：不修改集群、不影响业务，仅通过 API Server 只读监听资源

#### 易混淆点：kube-state-metrics vs cAdvisor vs node-exporter

很多新手会混淆这三个组件，一张表清晰区分：

表格







|          组件          |     核心作用      |           监控指标类型           |
| :--------------------: | :---------------: | :------------------------------: |
| **kube-state-metrics** | 监听 K8s 资源状态 | 资源状态、副本数、配置、生命周期 |
|      **cAdvisor**      |  监控容器运行时   |    容器 CPU、内存、磁盘、网络    |
|   **node-exporter**    |   监控节点主机    | 节点 CPU、内存、磁盘、网卡、负载 |

**三者关系**：

`node-exporter（节点） + cAdvisor（容器） + kube-state-metrics（资源状态）` = **Kubernetes 完整监控体系**

### kube-state-metrics 工作原理

#### 工作流程

1. **连接 API Server**：以只读权限访问 Kubernetes APIServer
2. **监听资源变化**：实时监听所有资源对象的创建、更新、删除事件
3. **生成标准指标**：将资源状态转换为 Prometheus 格式指标（如 `kube_pod_status_phase`）
4. **暴露指标接口**：在 `/metrics` 端口提供指标，供 Prometheus 采集

#### 核心特点

- **只读权限**：仅监听、不修改集群，绝对安全
- **轻量无状态**：不存储数据，重启不影响监控
- **自动发现**：资源变化实时同步，无需手动配置
- **高兼容**：适配所有 Kubernetes 版本，官方维护

### kube-state-metrics 常用核心指标（必看）

以下是监控、告警、可视化**最常用的 KSM 指标**，直接可用于 PromQL 查询：

####  Pod 相关

```
kube_pod_status_phase          # Pod 状态（Running=1,Pending=0）
kube_pod_container_status_restarts_total  # 容器重启次数
kube_pod_status_ready          # Pod 是否就绪
kube_pod_owner                 # Pod 所属工作负载
```

#### 工作负载相关

```
kube_deployment_status_replicas_available  # 可用副本数
kube_deployment_spec_replicas              # 期望副本数
kube_daemonset_status_number_available      # DaemonSet 可用 Pod 数
kube_job_status_completed                  # Job 是否完成
```

#### 存储相关

```
kube_pv_status_available       # PV 可用状态
kube_pvc_status_bound          # PVC 绑定状态（1=已绑定）
kube_pvc_capacity_storage_bytes # PVC 容量
```

#### 节点 / 集群相关

```
kube_node_status_ready         # 节点就绪状态
kube_node_status_condition     # 节点健康状态
kube_namespace_status_phase    # 命名空间状态
```

#### 网络相关

```
kube_service_info              # Service 信息
kube_ingress_info              # Ingress 信息
```

#### kube-state-metrics 部署

##### 安装kube-state-metrics

创建kube-state-metrics文件夹

```bash
[root@master grafana]# cd ../
[root@master prometheus]# mkdir metrics
[root@master prometheus]# cd metrics/
```

创建rbac

编写rabc文件

```bash
[root@master metrics]# vim kube-state-metrics-rbac.yaml
```

`kube-state-metrics-rbac.yaml`

```yaml
---
apiVersion: v1
kind: ServiceAccount
metadata:
  name: kube-state-metrics
  namespace: kube-system
---
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRole
metadata:
  name: kube-state-metrics
rules:
- apiGroups: [""]
  resources: ["nodes", "pods", "services", "resourcequotas", "replicationcontrollers", "limitranges", "persistentvolumeclaims", "persistentvolumes", "namespaces", "endpoints"]
  verbs: ["list", "watch"]
- apiGroups: ["extensions"]
  resources: ["daemonsets", "deployments", "replicasets"]
  verbs: ["list", "watch"]
- apiGroups: ["apps"]
  resources: ["statefulsets"]
  verbs: ["list", "watch"]
- apiGroups: ["batch"]
  resources: ["cronjobs", "jobs"]
  verbs: ["list", "watch"]
- apiGroups: ["autoscaling"]
  resources: ["horizontalpodautoscalers"]
  verbs: ["list", "watch"]
---
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRoleBinding
metadata:
  name: kube-state-metrics
roleRef:
  apiGroup: rbac.authorization.k8s.io
  kind: ClusterRole
  name: kube-state-metrics
subjects:
- kind: ServiceAccount
  name: kube-state-metrics
  namespace: kube-system
```

创建部署

```bash
[root@master metrics]# kubectl apply -f kube-state-metrics-rbac.yaml
serviceaccount/kube-state-metrics created
clusterrole.rbac.authorization.k8s.io/kube-state-metrics created
clusterrolebinding.rbac.authorization.k8s.io/kube-state-metrics created
```

部署kube-state-metrics

编写kube-state-metrics的deployment文件

```bash
[root@master metrics]# vim kube-state-metrics-deploy.yaml
```

`kube-state-metrics-deploy.yaml`

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: kube-state-metrics
  namespace: kube-system
spec:
  replicas: 1
  selector:
    matchLabels:
      app: kube-state-metrics
  template:
    metadata:
      labels:
        app: kube-state-metrics
    spec:
      serviceAccountName: kube-state-metrics
      containers:
      - name: kube-state-metrics
        image: registry.k8s.io/kube-state-metrics/kube-state-metrics:v2.10.1
        ports:
        - containerPort: 8080
```

创建部署

```bash
[root@master metrics]# kubectl apply -f kube-state-metrics-deploy.yaml
[root@master metrics]# kubectl get pod -n kube-system
NAME                                       READY   STATUS    RESTARTS      AGE
calico-kube-controllers-5857bf8d58-bqxfm   1/1     Running   3 (23h ago)   6d19h
calico-node-dmb4l                          1/1     Running   3 (23h ago)   6d19h
calico-node-pw2pm                          1/1     Running   3 (23h ago)   6d19h
calico-node-wwq46                          1/1     Running   3 (23h ago)   6d19h
coredns-567c556887-2xqvs                   1/1     Running   3 (23h ago)   6d19h
coredns-567c556887-gbdww                   1/1     Running   3 (23h ago)   6d19h
etcd-master                                1/1     Running   3 (23h ago)   6d19h
kube-apiserver-master                      1/1     Running   3 (23h ago)   6d19h
kube-controller-manager-master             1/1     Running   3 (23h ago)   6d19h
kube-proxy-2g7bf                           1/1     Running   3 (23h ago)   6d19h
kube-proxy-9fff8                           1/1     Running   3 (23h ago)   6d19h
kube-proxy-jkqtt                           1/1     Running   3 (23h ago)   6d19h
kube-scheduler-master                      1/1     Running   3 (23h ago)   6d19h
kube-state-metrics-7c7bcd6d87-r6sfk        1/1     Running   0             15s
```

创建service

创建service文件

```bash
[root@master metrics]# vim kube-state-metrics-service.yaml
```

`kube-state-metrics-service.yaml`

```yaml
apiVersion: v1
kind: Service
metadata:
  annotations:
    prometheus.io/scrape: 'true'
  name: kube-state-metrics
  namespace: kube-system
  labels:
    app: kube-state-metrics
spec:
  ports:
  - name: kube-state-metrics
    port: 8080
    protocol: TCP
  type: NodePort
  selector:
    app: kube-state-metrics

```

创建部署

```bash
[root@master metrics]# kubectl get svc -n kube-system
NAME                 TYPE        CLUSTER-IP      EXTERNAL-IP   PORT(S)                  AGE
kube-dns             ClusterIP   172.16.32.10    <none>        53/UDP,53/TCP,9153/TCP   6d19h
kube-state-metrics   NodePort    172.16.32.141   <none>        8080:30036/TCP           11s
```

访问web ui

http://192.168.54.10:30036/

![image-20260326180230667](./img/image-20260326180230667-1774519373703-1.png)

检测Prometheus是否检测到kube-state-metrics

> 检测到了

![image-20260326180436978](./img/image-20260326180436978.png)

可以检测到数据

![image-20260326180609838](./img/image-20260326180609838.png)

##### 登录grafana导入kubernetes仪表板

在grafana官方dashboard网站找一款kubernetes仪表板

> 我这里使用的是这个https://grafana.com/grafana/dashboards/13105-k8s-dashboard-cn-20240513-starsl-cn/

![image-20260326181214289](./img/image-20260326181214289.png)

一样的复制ID

![image-20260326181230985](./img/image-20260326181230985.png)

导入仪表板

![image-20260326180818356](./img/image-20260326180818356.png)

输入ID并加载

![image-20260326181302087](./img/image-20260326181302087.png)

修改面板名称并选择数据源

![image-20260326181421536](./img/image-20260326181421536.png)

导入之后即可看到面板了

> 所有的数据都有

![image-20260326181447402](./img/image-20260326181447402.png)

教程到此结束
