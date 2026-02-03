# Web后台管理端 PRD 文档

## 一、项目概述

### 1.1 项目背景
电脑租赁管理系统Web后台，用于管理配件、成品、租赁业务、应收账款、客户合同等核心业务流程。本系统将替代现有的Excel表格管理方式，实现数据的系统化、自动化管理。

### 1.2 技术栈选型
- **前端**: Vue 3 + Element Plus + Vite
- **后端**: Node.js + Express
- **数据库**: MySQL 8.0
- **部署**: 本地/云服务器
- **其他**: PDF生成(pdfkit)、Excel导入导出(xlsx)

### 1.3 今日交付目标
完成Web后台管理端的核心功能开发，包括10大模块的基础CRUD和业务逻辑。

### 1.4 对应Excel表结构（来源：DEMO.xlsm）
根据需求文档分析，系统需要对应以下Excel工作表：
| Excel表名 | 系统模块 | 说明 |
|-----------|----------|------|
| 配件库 | 配件管理 | 配件入库明细、费用、库存汇总 |
| 成品库 | 成品管理 | 成品入库明细、成本、库存汇总 |
| 命名规则 | 成品管理 | 成品编码/参考定价规则 |
| 二级页面 | 设备实例 | 设备编号清单、组装日期、售后情况 |
| 长租产值 | 长租管理 | 长租订单、租金/押金、现金流 |
| 短租产值 | 短租管理 | 短租订单、租金/押金、现金流 |
| 长租查询 | 报表中心 | 长租业务查询/统计 |
| 短租查询 | 报表中心 | 短租业务查询/统计 |
| 进销存查询 | 报表中心 | 成品进销存汇总 |
| 配件查询 | 报表中心 | 配件入库查询 |
| 出售查询 | 报表中心 | 出售明细查询 |
| 应收账款 | 财务管理 | 应收计划、账单状态 |
| 回款产值 | 财务管理 | 回款记录、付款方式 |
| 客户对账单 | 财务管理 | 对账单生成、PDF导出 |
| 出售产值 | 出售管理 | 出售记录、成本、利润 |
| 回收表 | 回收管理 | 回收记录、回收产值 |
| 报废库 | 报废管理 | 报废记录、库存扣减 |
| 客户 | 客户管理 | 客户基础信息 |
| 可易租订单表 | 合同管理 | 租赁服务订单模板 |
| 辅助 | 系统内部 | 数据汇总/导出中间表 |

---

## 二、功能模块拆解

### 模块1：配件管理模块 (优先级: P0)
> 对应Excel表：配件库

#### 1.1 配件入库登记
- **页面**: `/parts/inbound`
- **功能点**:
  - 表单录入：配件名称、类型、期初数量、入库数量、单价、运输成本、手续费、其他费用、摘要、供应商、经手人、支付方式、备注
  - 自动计算：金额 = 入库数量 × 单价 + 运输成本 + 手续费 + 其他费用
  - 支持批量导入Excel
  - 供应商管理
- **字段**:
  | 字段名 | 类型 | 说明 | 对应Excel列 |
  |--------|------|------|-------------|
  | inbound_date | datetime | 入库时间 | 入库时间 |
  | part_name | varchar(100) | 配件名称 | 配件名称 |
  | part_type | varchar(50) | 配件类型 | 类型 |
  | initial_qty | int | 期初数量 | 期初数量 |
  | inbound_qty | int | 入库数量 | 入库数量 |
  | unit_price | decimal(10,2) | 单价 | 单价 |
  | shipping_fee | decimal(10,2) | 运输成本 | 运输成本 |
  | handling_fee | decimal(10,2) | 手续费 | 手续费 |
  | other_fee | decimal(10,2) | 其他费用 | 其他费用 |
  | summary | varchar(200) | 摘要 | 摘要 |
  | amount | decimal(10,2) | 金额(自动计算) | 金额 |
  | supplier | varchar(100) | 供应商 | 供应商 |
  | handler | varchar(50) | 经手人 | 经手人 |
  | payment_method | varchar(50) | 支付方式 | 支付方式 |
  | remark | text | 备注 | 备注 |

#### 1.2 配件库存管理
- **页面**: `/parts/inventory`
- **功能点**:
  - 列表展示：配件名称、类型、期初数量、入库数量、成品使用、出售使用、报废配件、库存余量、总金额、平均单价
  - 搜索筛选：按配件名称、类型、供应商
  - 库存预警：低于阈值标红（可配置预警值）
  - 导出Excel报表
  - 库存盘点功能
- **字段**:
  | 字段名 | 类型 | 说明 | 计算公式 |
  |--------|------|------|----------|
  | part_id | int | 配件ID | - |
  | initial_qty | int | 期初数量 | 手动录入 |
  | inbound_qty | int | 入库数量 | 累计入库 |
  | used_qty | int | 成品使用数量 | 装机扣减 |
  | sold_qty | int | 出售使用数量 | 出售扣减 |
  | scrap_qty | int | 报废数量 | 报废扣减 |
  | stock_qty | int | 库存余量 | 期初+入库-使用-出售-报废 |
  | total_amount | decimal(10,2) | 总金额 | 期初金额+入库金额-成本分摊 |
  | avg_price | decimal(10,2) | 平均单价 | 总金额/库存余量 |
  | warning_threshold | int | 预警阈值 | 可配置 |

#### 1.3 配件成本核算
- **功能点**:
  - 采购成本 + 分摊费用 = 平均单价
  - 按批次追溯成本
  - 成本变动记录

---

### 模块2：成品（整机）管理模块 (优先级: P0)
> 对应Excel表：成品库、命名规则

#### 2.1 成品装配（BOM组合）
- **页面**: `/products/assemble`
- **功能点**:
  - 选择配件：多选配件组合（CPU + 内存 + 硬盘 + 主板 + 显卡 + 电源 + 机箱）
  - 自动生成编码：根据《命名规则》自动生成标准配置编码（如 b43、SR125）
  - 成本汇总：自动计算配件成本总和
  - 装机时自动扣减配件库存
- **命名规则**（来源：命名规则表）:
  | 配置组合 | 编码规则 | 示例 |
  |----------|----------|------|
  | i3系列主机 | b + 序号 | b41, b42, b43 |
  | i5系列主机 | SR + 序号 | SR125, SR126 |
  | i7系列主机 | i7 + 序号 | i701, i702 |
  | 显示器 | 尺寸 + 品牌首字母 | 24D, 27H |
- **字段**:
  | 字段名 | 类型 | 说明 |
  |--------|------|------|
  | product_code | varchar(50) | 成品编码（唯一） |
  | product_name | varchar(200) | 配置说明 |
  | cpu_spec | varchar(100) | CPU规格 |
  | memory_spec | varchar(100) | 内存规格 |
  | storage_spec | varchar(100) | 硬盘规格 |
  | motherboard_spec | varchar(100) | 主板规格 |
  | gpu_spec | varchar(100) | 显卡规格 |
  | power_spec | varchar(100) | 电源规格 |
  | case_spec | varchar(100) | 机箱规格 |
  | bom_parts | json | 配件清单 |
  | total_cost | decimal(10,2) | 成本总额 |
  | assemble_date | datetime | 组装日期 |

备注：Excel成品库未包含BOM明细，本功能为系统扩展；Excel导入仅映射成品编码/配置/成本等字段。

#### 2.2 成品入库登记
- **页面**: `/products/inbound`
- **功能点**:
  - 成品编码、类型、自建配置、配置、入库时间、期初数量、入库数量
  - 实际单价、运输成本、手续费、其他费用、摘要、总金额自动汇总
  - 供应商、经手人、备注登记
  - 批量入库
- **字段**:
  | 字段名 | 类型 | 说明 | 对应Excel列 |
  |--------|------|------|-------------|
  | inbound_date | datetime | 入库时间 | 入库时间 |
  | product_code | varchar(50) | 成品编码 | 成品编码 |
  | product_type | varchar(50) | 类型 | 类型 |
  | custom_config | varchar(200) | 自建配置 | 自建配置(成品只录增加的配置) |
  | config | varchar(200) | 配置 | 配置 |
  | unit_price | decimal(10,2) | 实际单价 | 实际单价 |
  | shipping_fee | decimal(10,2) | 运输成本 | 运输成本 |
  | handling_fee | decimal(10,2) | 手续费 | 手续费 |
  | other_fee | decimal(10,2) | 其他费用 | 其他费用 |
  | summary | varchar(200) | 摘要 | 摘要 |
  | total_amount | decimal(10,2) | 总金额 | 总金额 |
  | initial_qty | int | 期初数量 | 期初数量 |
  | inbound_qty | int | 入库数量 | 入库数量 |
  | supplier | varchar(100) | 供应商 | 供应商 |
  | handler | varchar(50) | 经手人 | 经手人 |
  | remark | text | 备注 | 备注 |

#### 2.3 成品库存管理
- **页面**: `/products/inventory`
- **功能点**:
  - 列表展示：成品编码、详细配置、期初数量、入库数量、长租使用、出售、库存余量、金额、平均单价
  - 短租占用来源于短租产值/短租查询（报表联动统计）
  - 进销存查询联动
- **字段**:
  | 字段名 | 类型 | 说明 |
  |--------|------|------|
  | product_id | int | 成品ID |
  | product_code | varchar(50) | 成品编码 |
  | config_detail | varchar(200) | 详细配置 |
  | initial_qty | int | 期初数量 |
  | inbound_qty | int | 入库数量 |
  | amount | decimal(10,2) | 金额 |
  | long_rent_qty | int | 长租使用 |
  | sold_qty | int | 出售 |
  | stock_qty | int | 库存余量 |
  | avg_price | decimal(10,2) | 平均单价 |
  | short_rent_qty | int | 短租占用(报表统计) |

---

### 模块3：设备实例管理模块 (优先级: P0)
> 对应Excel表：二级页面

#### 3.1 设备档案管理
- **页面**: `/devices/list`
- **功能点**:
  - 设备编号生成：CD001、CD002...自动递增
  - 绑定成品：选择成品型号，包含标准配置
  - 状态管理：在库/已租/维修中/报废
  - 售后记录：售后次数、售后时间、售后描述
  - 设备生命周期追踪
- **字段**:
  | 字段名 | 类型 | 说明 |
  |--------|------|------|
  | device_no | varchar(50) | 设备编号（如CD001） |
  | product_id | int | 成品ID |
  | product_code | varchar(50) | 成品编码 |
  | status | enum | 状态：in_stock/rented/repairing/scrapped |
  | customer_id | int | 当前租用客户ID |
  | order_id | int | 当前关联订单ID |
  | after_sale_count | int | 售后次数 |
  | last_after_sale_date | datetime | 最后售后时间 |
  | after_sale_desc | text | 售后描述 |
  | created_at | datetime | 创建时间 |
- **Excel字段对照**:
  | Excel列 | 系统字段 | 说明 |
  |--------|----------|------|
  | 设备编号(CD001等) | device_no | 设备编号清单 |
  | 组装日期 | assemble_date | 对应Excel“组装日期” |
  | 售后情况 | after_sale_desc | 对应Excel“售后情况” |
备注：Excel二级页面仅包含设备编号清单与组装/售后信息，设备状态、关联订单等字段为系统扩展。

---

### 模块4：租赁业务管理模块 (优先级: P0)
> 对应Excel表：长租产值、短租产值

#### 4.1 长租订单管理
- **页面**: `/rental/long-term`
- **功能点**:
  - 创建订单：订单编号、客户、商品编码、配置、数量、月租金、押金
  - 多商品组合租赁：一个订单可包含多个商品编码（主机 + 显示器等）
  - 计费方式：月付/季付/半年付/补差
  - 出租管理：设备状态变更为"已租"，库存占用数量增加
  - 退租管理：归还后设备重新入库或进入"报废/维修/待整备"状态
  - 使用情况统计：出租时间、数量、实收租金统计
- **字段**:
  | 字段名 | 类型 | 说明 |
  |--------|------|------|
  | order_no | varchar(50) | 订单编号 |
  | customer_id | int | 客户ID |
  | customer_name | varchar(100) | 客户名称 |
  | order_items | json | 商品明细 |
  | payment_type | enum | 付款方式：monthly/quarterly/half_yearly |
  | payment_method | varchar(50) | 支付方式：对公/微信/支付宝等 |
  | monthly_rent | decimal(10,2) | 月租金 |
  | deposit | decimal(10,2) | 押金 |
  | start_date | date | 起租日期 |
  | end_date | date | 到期日期 |
  | actual_return_date | date | 实际归还日期 |
  | status | enum | 状态：active/returned/terminated |
  | total_rent | decimal(10,2) | 总租金 |
  | received_rent | decimal(10,2) | 已收租金 |
  | receivable_payable | decimal(10,2) | 应收/付 |
  | cash_flow | decimal(10,2) | 日现金流量 |
  | remark | text | 备注 |
- **Excel字段对照（长租产值）**:
  | Excel列 | 系统字段 | 说明 |
  |---------|----------|------|
  | 出租时间 | start_date | 出租时间/起租日期 |
  | 订单编号 | order_no | 订单编号 |
  | 客户 | customer_name | 客户名称 |
  | 商品编码 | order_items.product_code | 支持多商品 |
  | 实际配置 | order_items.config | 实际配置 |
  | 数量 | order_items.quantity | 数量 |
  | 租金收入(月租金) | monthly_rent | 月租金 |
  | 租金收入(付款方式) | payment_type | 月付/季付/半年付 |
  | 租金收入(租金实收) | received_rent | 租金实收 |
  | 押金收入(单价/合计) | deposit | 押金 |
  | 应收/付 | receivable_payable | 长租应收/付 |
  | 日现金流量 | cash_flow | 日现金流量 |
  | 付款方式 | payment_method | 对公/微信/支付宝等 |
  | 备注 | remark | 备注 |

**order_items JSON结构**:
```json
[
  {
    "product_id": 1,
    "product_code": "SR125",
    "config": "i5-12400/16G/512G SSD",
    "quantity": 5,
    "device_nos": ["CD001", "CD002", "CD003", "CD004", "CD005"],
    "monthly_rent": 200
  },
  {
    "product_id": 2,
    "product_code": "24D",
    "config": "24寸显示器",
    "quantity": 5,
    "device_nos": ["XS001", "XS002", "XS003", "XS004", "XS005"],
    "monthly_rent": 50
  }
]
```

#### 4.2 短租订单管理
- **页面**: `/rental/short-term`
- **功能点**:
  - 创建订单：起租日期、到期日期、数量、租金
  - 特殊计费规则：租几送几、补差、按天计费、按月计费
  - 收款记录：实收金额记录、付款方式、回款金额统计
- **字段**:
  | 字段名 | 类型 | 说明 |
  |--------|------|------|
  | （继承长租字段） | - | - |
  | billing_rule | varchar(100) | 计费规则描述（如"租3送1"） |
  | daily_rate | decimal(10,2) | 日租金 |
  | free_days | int | 赠送天数 |
- **Excel字段对照（短租产值）**:
  | Excel列 | 系统字段 | 说明 |
  |---------|----------|------|
  | 出租日期 | start_date | 出租日期 |
  | 订单编号 | order_no | 订单编号 |
  | 客户 | customer_name | 客户名称 |
  | 商品编码 | order_items.product_code | 支持多商品 |
  | 标准配置 | order_items.config | 标准配置 |
  | 修改配置 | order_items.modified_config | 修改配置 |
  | 起租时间 | start_date | 起租时间 |
  | 到期时间 | end_date | 到期时间 |
  | 数量 | order_items.quantity | 数量 |
  | 租金收入(单价) | daily_rate | 单价 |
  | 租金收入(付款方式) | payment_type | 付款方式/计费 |
  | 租金收入(实收金额) | received_rent | 实收金额 |
  | 押金合计 | deposit | 押金合计 |
  | 应收/付 | receivable_payable | 短租应收/付 |
  | 日现金流量 | cash_flow | 日现金流量 |
  | 付款方式 | payment_method | 对公/微信/支付宝等 |
  | 状态 | status | A/完成等 |
  | 备注 | remark | 备注 |

---

### 模块5：应收账款与回款管理模块 (优先级: P0)
> 对应Excel表：应收账款、回款产值

#### 5.1 应收账款管理（按期自动生成）
- **页面**: `/finance/receivables`
- **功能点**:
  - 自动生成应收计划：根据租期 & 付款方式拆成多期账单
  - 月租金分期规则：月/季/半年/按天/补差全适配
  - 账单状态管理：已收/未收/逾期/减免
  - 下期付款日自动计算：自动更新"下次付款时间""账单进度"
- **字段**:
  | 字段名 | 类型 | 说明 |
  |--------|------|------|
  | bill_no | varchar(50) | 账单编号 |
  | order_id | int | 订单ID |
  | order_no | varchar(50) | 订单编号 |
  | customer_id | int | 客户ID |
  | customer_name | varchar(100) | 客户名称 |
  | period_no | int | 第几期 |
  | due_date | date | 应付日期 |
  | amount | decimal(10,2) | 应收金额 |
  | paid_amount | decimal(10,2) | 已收金额 |
  | unpaid_amount | decimal(10,2) | 未收金额(自动计算) |
  | status | enum | 状态：unpaid/paid/overdue/waived |
  | next_due_date | date | 下期付款日 |
- **Excel字段对照（应收账款）**:
  | Excel列 | 系统字段 | 说明 |
  |---------|----------|------|
  | 订单编号 | order_no | 订单编号 |
  | 公司 | customer_name | 客户名称 |
  | 商品编码 | order_items.product_code | 来自订单明细 |
  | 配置 | order_items.config | 来自订单明细 |
  | 租赁起止 | start_date/end_date | 起租/结束日期 |
  | 设备数量 | order_items.quantity | 数量 |
  | 月租金 | monthly_rent | 月租金 |
  | 付款方式 | payment_type | 月付/季付/半年付 |
  | 账单进度(月数) | period_no | 期次/进度 |
  | 下期付款 | next_due_date | 下期付款日 |
  | 付款日期 | payment_date | 来自回款记录 |
  | 使用期间 | usage_period | 期间描述 |
  | 应付金额 | amount | 应收金额 |
  | 已付金额 | paid_amount | 已收金额 |
  | 状态 | status | 账单状态 |

#### 5.2 回款记录管理
- **页面**: `/finance/payments`
- **功能点**:
  - 回款登记：回款日期、消费客户、订单编号、金额、配置、商品编码
  - 冲抵应收账款：自动对应到账单，更新"已收金额/未收金额"
  - 回款方式管理：支持银行、微信、支付宝、现金等
  - 回款统计：按客户、订单、商品维度计算日现金流、累计回款
- **字段**:
  | 字段名 | 类型 | 说明 |
  |--------|------|------|
  | payment_no | varchar(50) | 回款编号 |
  | customer_id | int | 客户ID |
  | customer_name | varchar(100) | 消费客户 |
  | order_id | int | 订单ID |
  | order_no | varchar(50) | 订单编号 |
  | product_code | varchar(50) | 商品编码 |
  | config | varchar(200) | 配置说明 |
  | amount | decimal(10,2) | 回款金额 |
  | cash_flow | decimal(10,2) | 日现金流量 |
  | payment_method | enum | 付款方式：bank/wechat/alipay/cash |
  | payment_date | date | 回款日期 |
  | bill_ids | json | 冲抵的账单ID列表 |
  | remark | text | 备注 |
- **Excel字段对照（回款产值）**:
  | Excel列 | 系统字段 | 说明 |
  |---------|----------|------|
  | 回款日期 | payment_date | 回款日期 |
  | 订单编号 | order_no | 订单编号 |
  | 客户 | customer_name | 客户名称 |
  | 商品编码 | product_code | 商品编码 |
  | 详细配置 | config | 详细配置 |
  | 日现金流量 | cash_flow/amount | 现金流量 |
  | 付款方式 | payment_method | 对公/微信/支付宝等 |
  | 备注 | remark | 备注 |

---

### 模块6：客户对账管理 (优先级: P1)
> 对应Excel表：客户对账单

#### 6.1 对账单生成
- **页面**: `/finance/statements`
- **功能点**:
  - 自动生成客户对账单：汇总应收、实收、欠款、补差金额、应退金额
  - 使用期间自动计算：套用模板逻辑生成"使用期间 xx 至 xx"
  - 自动生成付款提醒："请在 xx 日前支付 xx 元"模块自动生成
  - 导出对账单PDF：生成可发送给客户的对账表
- **字段**:
  | 字段名 | 类型 | 说明 |
  |--------|------|------|
  | statement_no | varchar(50) | 对账单编号 |
  | customer_id | int | 客户ID |
  | customer_name | varchar(100) | 客户名称 |
  | period_start | date | 账期开始 |
  | period_end | date | 账期结束 |
  | total_receivable | decimal(10,2) | 应收总额 |
  | total_paid | decimal(10,2) | 已收总额 |
  | outstanding | decimal(10,2) | 欠款金额 |
  | adjustment | decimal(10,2) | 补差金额 |
  | refund_amount | decimal(10,2) | 应退金额 |
  | next_due_date | date | 下期付款日 |
  | next_due_amount | decimal(10,2) | 下期应付金额 |
  | usage_period | varchar(100) | 使用期间描述 |
  | payment_reminder | text | 付款提醒文案 |
- **Excel字段对照（客户对账单）**:
  | Excel列 | 系统字段 | 说明 |
  |---------|----------|------|
  | 订单编号 | order_no | 订单编号 |
  | 公司 | customer_name | 客户名称 |
  | 商品编码 | product_code | 商品编码 |
  | 配置 | config | 配置说明 |
  | 租赁起止 | start_date/end_date | 起租/结束日期 |
  | 设备数量 | quantity | 数量 |
  | 月租金 | monthly_rent | 月租金 |
  | 付款方式 | payment_type | 付款方式 |
  | 账单进度(月数) | period_no | 账单进度 |
  | 下期付款 | next_due_date | 下期付款日 |
  | 状态 | status | 账单状态 |
  | 客户 | customer_name | 查询条件 |

---

### 模块7：出售/回收/报废管理模块 (优先级: P1)
> 对应Excel表：出售产值、回收表、报废库

#### 7.1 出售业务管理
- **页面**: `/business/sales`
- **功能点**:
  - 出售记录管理：出售日期、商品编码、标准配置、数量、应收/已收金额
  - 出售成本计算：支持快递费、手续费、其他费用、利润统计
  - 库存同步更新：出售数量影响库存余量
- **字段**:
  | 字段名 | 类型 | 说明 |
  |--------|------|------|
  | sale_no | varchar(50) | 出售单号(系统) |
  | sale_date | date | 出售日期 |
  | product_code | varchar(50) | 商品编码 |
  | standard_config | varchar(200) | 标准配置 |
  | quantity | int | 数量 |
  | receivable_amount | decimal(10,2) | 应收金额 |
  | received_amount | decimal(10,2) | 已收金额 |
  | express_fee | decimal(10,2) | 快递 |
  | handling_fee | decimal(10,2) | 手续费 |
  | other_fee | decimal(10,2) | 其他 |
  | total_cost | decimal(10,2) | 合计成本 |
  | summary | varchar(200) | 摘要 |
  | profit | decimal(10,2) | 利润(自动计算) |
  | customer | varchar(100) | 客户 |
  | payment_method | varchar(50) | 支付方式 |
  | remark | text | 备注 |

#### 7.2 回收业务管理
- **页面**: `/business/recycle`
- **功能点**:
  - 回收记录管理：回收日期、回收人、客户、类型、配置、数量、金额、支付方式
  - 回收产值登记：出售日期、应收/已收、成本、利润、提成
  - 回收后入库管理：可转入"可再次出租库存"或"待整备状态"
- **回收记录字段**:
  | 字段名 | 类型 | 说明 |
  |--------|------|------|
  | recycle_no | varchar(50) | 回收单号(系统) |
  | recycle_date | date | 回收日期 |
  | recycler | varchar(50) | 回收人 |
  | customer | varchar(100) | 客户 |
  | item_type | varchar(50) | 类型 |
  | config | varchar(200) | 配置 |
  | quantity | int | 数量 |
  | amount | decimal(10,2) | 金额 |
  | payment_method | varchar(50) | 支付方式 |
  | remark | text | 备注 |
- **回收产值字段**:
  | 字段名 | 类型 | 说明 |
  |--------|------|------|
  | sale_date | date | 出售日期 |
  | category | varchar(50) | 类似 |
  | config | varchar(200) | 配置 |
  | recycle_info | varchar(200) | 回收信息 |
  | recycler | varchar(50) | 回收人 |
  | recycle_unit_price | decimal(10,2) | 回收单价 |
  | recycle_date | date | 回收日期 |
  | seller | varchar(50) | 出售人 |
  | quantity | int | 数量 |
  | receivable_amount | decimal(10,2) | 应收金额 |
  | received_amount | decimal(10,2) | 已收金额 |
  | express_fee | decimal(10,2) | 快递 |
  | handling_fee | decimal(10,2) | 手续费 |
  | other_fee | decimal(10,2) | 其他 |
  | total_cost | decimal(10,2) | 合计成本 |
  | summary | varchar(200) | 摘要 |
  | profit | decimal(10,2) | 利润 |
  | customer | varchar(100) | 客户 |
  | payment_method | varchar(50) | 支付方式 |
  | commission_amount | decimal(10,2) | 提成金额 |

#### 7.3 报废业务管理
- **页面**: `/business/scrap`
- **功能点**:
  - 报废登记：报废日期、商品编码、标准配置、数量、摘要
  - 自动减少库存：报废数量同步减少
  - 报废记录可追踪：设备生命周期查看中体现报废节点
- **字段**:
  | 字段名 | 类型 | 说明 |
  |--------|------|------|
  | scrap_no | varchar(50) | 报废单号(系统) |
  | scrap_date | date | 报废日期 |
  | product_code | varchar(50) | 商品编码 |
  | standard_config | varchar(200) | 标准配置 |
  | quantity | int | 数量 |
  | summary | varchar(200) | 摘要/备注 |

---

### 模块8：客户管理模块 (优先级: P1)
> 对应Excel表：客户

#### 8.1 客户信息管理
- **页面**: `/customers/list`
- **功能点**:
  - 客户基础信息维护：名称、联系人、电话、地址、税号、合同编号等
  - 客户合同关联：客户名下所有合同、订单、设备关系
  - 客户设备查看：名下所有设备数量、租赁状态、租金
- **字段**:
  | 字段名 | 类型 | 说明 |
  |--------|------|------|
  | customer_name | varchar(100) | 客户名称 |
  | contact_person | varchar(50) | 对接人 |
  | phone | varchar(20) | 联系电话 |
  | address | varchar(200) | 地址 |
  | contract_no | varchar(50) | 合同编号 |
  | contract_type | varchar(20) | 合同类型 |
  | next_order_no | varchar(50) | 下次统一时间客户订单编号(手动同步) |
  | tax_no | varchar(50) | 税号 |
  | device_detail | text | 设备详情 |
  | auto_contract | varchar(20) | 自动生成合同 |
  | pdf_link | varchar(200) | 上传pdf查看 |
  | short_name | varchar(50) | 简称(系统扩展) |
  | email | varchar(100) | 邮箱(系统扩展) |
  | bank_account | varchar(100) | 银行账号(系统扩展) |
  | bank_name | varchar(100) | 开户行(系统扩展) |
  | customer_type | enum | 客户类型：enterprise/individual(系统扩展) |
  | status | enum | 状态：active/inactive(系统扩展) |
  | created_at | datetime | 创建时间(系统扩展) |

---

### 模块9：合同管理模块 (优先级: P2)
> 对应Excel表：可易租订单表

#### 9.1 合同管理
- **页面**: `/contracts/list`
- **功能点**:
  - 合同模板配置：系统存储Word合同条款，动态填充字段
  - 自动生成正式合同：自动填充客户信息、租赁物型号、租金、期限等
  - 合同生成PDF：一键导出合同PDF
  - 电子签名（选配）：支持甲乙双方线上签署
- **字段**:
  | 字段名 | 类型 | 说明 |
  |--------|------|------|
  | contract_no | varchar(50) | 合同编号 |
  | customer_id | int | 客户ID |
  | customer_name | varchar(100) | 客户名称 |
  | template_id | int | 模板ID |
  | contract_data | json | 合同字段数据 |
  | rental_items | json | 租赁物明细 |
  | total_rent | decimal(10,2) | 总租金 |
  | deposit | decimal(10,2) | 押金 |
  | start_date | date | 合同开始日期 |
  | end_date | date | 合同结束日期 |
  | status | enum | 状态：draft/signed/terminated |
  | sign_date | date | 签署日期 |
  | sign_image | text | 签名图片(base64) |
- **Excel字段对照（可易租订单表）**:
  | Excel列 | 系统字段 | 说明 |
  |---------|----------|------|
  | 收货主体 | customer_name | 客户名称 |
  | 联系人 | contact_person | 联系人 |
  | 联系电话 | phone | 联系电话 |
  | 交付地址 | address | 交付地址 |
  | 租赁期限 | start_date/end_date | 起止日期 |
  | 订单编号 | order_no | 订单编号 |
  | 序号 | item_index | 明细序号 |
  | 类型及价值 | item_type | 类型及价值 |
  | 单价(元/台/月) | unit_price | 单价 |
  | 数量(台) | quantity | 数量 |
  | 付款方式 | payment_type | 半年/季度等 |
  | 租金(元) | rent_amount | 租金 |
  | 押金(元) | deposit | 押金 |

---

### 模块10：报表中心模块 (优先级: P1)
> 对应Excel表：进销存查询、长租查询、短租查询、配件查询、出售查询

#### 10.1 进销存报表
- **页面**: `/reports/inventory`
- **功能点**:
  - 按成品编码汇总：库存、长租、短租、出售、产值等
  - 时间范围筛选
  - 导出Excel
- **报表字段**:
  | 字段 | 说明 |
  |------|------|
  | 成品编码 | 商品编码 |
  | 成品配置 | 标准配置描述 |
  | 成品数量 | 成品数量 |
  | 长租数量 | 长租数量 |
  | 长租金额 | 长租金额 |
  | 短租数量 | 短租数量 |
  | 短租金额 | 短租金额 |
  | 出售数量 | 出售数量 |
  | 出售金额 | 出售金额 |
  | 回款产值 | 回款产值 |
  | 资产库存数量 | 资产库存数量 |
  | 实际库存数量 | 实际库存数量 |

#### 10.2 长租业务统计报表
- **页面**: `/reports/long-rental`
- **功能点**:
  - 分客户/分商品的租赁金额、数量
  - 租赁时长分析
  - 图表展示：柱状图、折线图

#### 10.3 短租业务统计报表
- **页面**: `/reports/short-rental`
- **功能点**:
  - 同长租，针对短租业务
  - 日租金统计

#### 10.4 配件查询报表
- **页面**: `/reports/parts`
- **功能点**:
  - 按入库时间/配件名称/入库类型筛选
  - 显示期初数量、入库数量、进货单价、金额
- **报表字段**:
  | 字段 | 说明 |
  |------|------|
  | 入库时间 | 入库时间 |
  | 商品名称 | 配件名称 |
  | 入库类型 | 类型 |
  | 期初数量 | 期初数量 |
  | 入库数量 | 入库数量 |
  | 进货单价 | 进货单价 |
  | 金额 | 金额 |
  | 供应商 | 供应商 |
  | 经手人 | 经手人 |
  | 支付方式 | 支付方式 |
  | 备注 | 备注 |

#### 10.5 出售查询报表
- **页面**: `/reports/sales`
- **功能点**:
  - 按客户/商品编码/日期筛选
  - 展示出售单价、金额与配置变更
- **报表字段**:
  | 字段 | 说明 |
  |------|------|
  | 出售日期 | 出售日期 |
  | 商品编码 | 商品编码 |
  | 标准配置 | 标准配置 |
  | 修改配置 | 修改配置 |
  | 数量 | 数量 |
  | 出售单价 | 出售单价 |
  | 金额 | 金额 |
  | 客户 | 客户 |
  | 支付方式 | 支付方式 |
  | 备注 | 备注 |

#### 10.6 回款汇总报表
- **页面**: `/reports/payments`
- **功能点**:
  - 按日、周、月统计现金流
  - 回款方式占比
  - 趋势分析

#### 10.7 应收账款报表
- **页面**: `/reports/receivables`
- **功能点**:
  - 应收、未收、逾期统计
  - 账龄分析：30天内、30-60天、60-90天、90天以上
  - 客户欠款排行

#### 10.8 客户资产报表
- **页面**: `/reports/customer-assets`
- **功能点**:
  - 客户设备数量
  - 租用状态
  - 回款情况

---

## 三、数据库设计

### 3.1 核心表结构（优化版）

#### 表1: parts (配件表)
```sql
CREATE TABLE parts (
  id INT PRIMARY KEY AUTO_INCREMENT,
  inbound_date DATETIME COMMENT '入库时间',
  part_name VARCHAR(100) NOT NULL COMMENT '配件名称',
  part_type VARCHAR(50) COMMENT '配件类型',
  initial_qty INT DEFAULT 0 COMMENT '期初数量',
  inbound_qty INT DEFAULT 0 COMMENT '入库数量',
  unit_price DECIMAL(10,2) COMMENT '单价',
  shipping_fee DECIMAL(10,2) DEFAULT 0 COMMENT '运输成本',
  handling_fee DECIMAL(10,2) DEFAULT 0 COMMENT '手续费',
  other_fee DECIMAL(10,2) DEFAULT 0 COMMENT '其他费用',
  summary VARCHAR(200) COMMENT '摘要',
  amount DECIMAL(10,2) COMMENT '金额',
  supplier VARCHAR(100) COMMENT '供应商',
  handler VARCHAR(50) COMMENT '经手人',
  payment_method VARCHAR(50) COMMENT '支付方式',
  remark TEXT COMMENT '备注',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
```

#### 表2: parts_inventory (配件库存表)
```sql
CREATE TABLE parts_inventory (
  id INT PRIMARY KEY AUTO_INCREMENT,
  part_id INT NOT NULL,
  initial_qty INT DEFAULT 0 COMMENT '期初数量',
  inbound_qty INT DEFAULT 0 COMMENT '入库数量',
  used_qty INT DEFAULT 0 COMMENT '成品使用数量',
  sold_qty INT DEFAULT 0 COMMENT '出售使用数量',
  scrap_qty INT DEFAULT 0 COMMENT '报废数量',
  stock_qty INT GENERATED ALWAYS AS (initial_qty + inbound_qty - used_qty - sold_qty - scrap_qty) STORED COMMENT '库存余量',
  total_amount DECIMAL(10,2) COMMENT '总金额',
  avg_price DECIMAL(10,2) COMMENT '平均单价',
  warning_threshold INT DEFAULT 10 COMMENT '预警阈值',
  last_update DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (part_id) REFERENCES parts(id)
);
```

#### 表3: products (成品表)
```sql
CREATE TABLE products (
  id INT PRIMARY KEY AUTO_INCREMENT,
  product_code VARCHAR(50) UNIQUE NOT NULL COMMENT '成品编码',
  product_type VARCHAR(50) COMMENT '类型',
  custom_config VARCHAR(200) COMMENT '自建配置',
  config VARCHAR(200) COMMENT '配置',
  unit_price DECIMAL(10,2) COMMENT '实际单价',
  shipping_fee DECIMAL(10,2) DEFAULT 0 COMMENT '运输成本',
  handling_fee DECIMAL(10,2) DEFAULT 0 COMMENT '手续费',
  other_fee DECIMAL(10,2) DEFAULT 0 COMMENT '其他费用',
  summary VARCHAR(200) COMMENT '摘要',
  total_amount DECIMAL(10,2) COMMENT '总金额',
  initial_qty INT DEFAULT 0 COMMENT '期初数量',
  inbound_qty INT DEFAULT 0 COMMENT '入库数量',
  supplier VARCHAR(100) COMMENT '供应商',
  handler VARCHAR(50) COMMENT '经手人',
  inbound_date DATETIME COMMENT '入库时间',
  remark TEXT COMMENT '备注',
  product_name VARCHAR(200) COMMENT '配置说明',
  cpu_spec VARCHAR(100) COMMENT 'CPU规格',
  memory_spec VARCHAR(100) COMMENT '内存规格',
  storage_spec VARCHAR(100) COMMENT '硬盘规格',
  motherboard_spec VARCHAR(100) COMMENT '主板规格',
  gpu_spec VARCHAR(100) COMMENT '显卡规格',
  power_spec VARCHAR(100) COMMENT '电源规格',
  case_spec VARCHAR(100) COMMENT '机箱规格',
  bom_parts JSON COMMENT '配件清单',
  total_cost DECIMAL(10,2) COMMENT '成本总额',
  assemble_date DATETIME COMMENT '组装日期',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
```

#### 表4: products_inventory (成品库存表)
```sql
CREATE TABLE products_inventory (
  id INT PRIMARY KEY AUTO_INCREMENT,
  product_id INT NOT NULL,
  initial_qty INT DEFAULT 0 COMMENT '期初数量',
  inbound_qty INT DEFAULT 0 COMMENT '入库数量',
  amount DECIMAL(10,2) COMMENT '金额',
  long_rent_qty INT DEFAULT 0 COMMENT '长租使用',
  sold_qty INT DEFAULT 0 COMMENT '出售',
  stock_qty INT DEFAULT 0 COMMENT '库存余量',
  avg_price DECIMAL(10,2) COMMENT '平均单价',
  short_rent_qty INT DEFAULT 0 COMMENT '短租占用(报表统计)',
  available_qty INT GENERATED ALWAYS AS (stock_qty - long_rent_qty - short_rent_qty) STORED COMMENT '在库余量',
  last_update DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (product_id) REFERENCES products(id)
);
```

#### 表5: devices (设备实例表)
```sql
CREATE TABLE devices (
  id INT PRIMARY KEY AUTO_INCREMENT,
  device_no VARCHAR(50) UNIQUE NOT NULL COMMENT '设备编号',
  product_id INT COMMENT '成品ID',
  product_code VARCHAR(50) COMMENT '成品编码',
  assemble_date DATETIME COMMENT '组装日期',
  status ENUM('in_stock', 'rented', 'repairing', 'scrapped') DEFAULT 'in_stock' COMMENT '状态',
  customer_id INT COMMENT '当前租用客户ID',
  order_id INT COMMENT '当前关联订单ID',
  after_sale_count INT DEFAULT 0 COMMENT '售后次数',
  last_after_sale_date DATETIME COMMENT '最后售后时间',
  after_sale_desc TEXT COMMENT '售后描述',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (product_id) REFERENCES products(id)
);
```

#### 表6: customers (客户表)
```sql
CREATE TABLE customers (
  id INT PRIMARY KEY AUTO_INCREMENT,
  customer_name VARCHAR(100) NOT NULL COMMENT '客户名称',
  short_name VARCHAR(50) COMMENT '简称',
  contact_person VARCHAR(50) COMMENT '对接人',
  phone VARCHAR(20) COMMENT '联系电话',
  email VARCHAR(100) COMMENT '邮箱',
  address VARCHAR(200) COMMENT '地址',
  contract_no VARCHAR(50) COMMENT '合同编号',
  contract_type VARCHAR(20) COMMENT '合同类型',
  next_order_no VARCHAR(50) COMMENT '下次统一时间客户订单编号',
  tax_no VARCHAR(50) COMMENT '税号',
  device_detail TEXT COMMENT '设备详情',
  auto_contract VARCHAR(20) COMMENT '自动生成合同',
  pdf_link VARCHAR(200) COMMENT '上传pdf查看',
  bank_account VARCHAR(100) COMMENT '银行账号',
  bank_name VARCHAR(100) COMMENT '开户行',
  customer_type ENUM('enterprise', 'individual') DEFAULT 'enterprise' COMMENT '客户类型',
  status ENUM('active', 'inactive') DEFAULT 'active' COMMENT '状态',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
```

#### 表7: rental_orders (租赁订单表)
```sql
CREATE TABLE rental_orders (
  id INT PRIMARY KEY AUTO_INCREMENT,
  order_no VARCHAR(50) UNIQUE NOT NULL COMMENT '订单编号',
  customer_id INT NOT NULL COMMENT '客户ID',
  customer_name VARCHAR(100) COMMENT '客户名称',
  rental_type ENUM('long_term', 'short_term') NOT NULL COMMENT '租赁类型',
  order_items JSON COMMENT '商品明细',
  payment_type ENUM('monthly', 'quarterly', 'half_yearly', 'daily') COMMENT '付款方式',
  payment_method VARCHAR(50) COMMENT '支付方式',
  monthly_rent DECIMAL(10,2) COMMENT '月租金',
  deposit DECIMAL(10,2) COMMENT '押金',
  start_date DATE COMMENT '起租日期',
  end_date DATE COMMENT '到期日期',
  actual_return_date DATE COMMENT '实际归还日期',
  status ENUM('active', 'returned', 'terminated') DEFAULT 'active' COMMENT '状态',
  billing_rule VARCHAR(100) COMMENT '计费规则',
  daily_rate DECIMAL(10,2) COMMENT '日租金',
  free_days INT DEFAULT 0 COMMENT '赠送天数',
  total_rent DECIMAL(10,2) COMMENT '总租金',
  received_rent DECIMAL(10,2) DEFAULT 0 COMMENT '已收租金',
  receivable_payable DECIMAL(10,2) COMMENT '应收/付',
  cash_flow DECIMAL(10,2) COMMENT '日现金流量',
  remark TEXT COMMENT '备注',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (customer_id) REFERENCES customers(id)
);
```

#### 表8: receivables (应收账款表)
```sql
CREATE TABLE receivables (
  id INT PRIMARY KEY AUTO_INCREMENT,
  bill_no VARCHAR(50) UNIQUE NOT NULL COMMENT '账单编号',
  order_id INT NOT NULL COMMENT '订单ID',
  order_no VARCHAR(50) COMMENT '订单编号',
  customer_id INT NOT NULL COMMENT '客户ID',
  customer_name VARCHAR(100) COMMENT '客户名称',
  period_no INT COMMENT '第几期',
  due_date DATE COMMENT '应付日期',
  amount DECIMAL(10,2) COMMENT '应收金额',
  paid_amount DECIMAL(10,2) DEFAULT 0 COMMENT '已收金额',
  unpaid_amount DECIMAL(10,2) GENERATED ALWAYS AS (amount - paid_amount) STORED COMMENT '未收金额',
  status ENUM('unpaid', 'paid', 'overdue', 'waived') DEFAULT 'unpaid' COMMENT '状态',
  next_due_date DATE COMMENT '下期付款日',
  payment_date DATE COMMENT '付款日期',
  usage_period VARCHAR(100) COMMENT '使用期间',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (order_id) REFERENCES rental_orders(id),
  FOREIGN KEY (customer_id) REFERENCES customers(id)
);
```

#### 表9: payments (回款记录表)
```sql
CREATE TABLE payments (
  id INT PRIMARY KEY AUTO_INCREMENT,
  payment_no VARCHAR(50) UNIQUE NOT NULL COMMENT '回款编号',
  customer_id INT NOT NULL COMMENT '客户ID',
  customer_name VARCHAR(100) COMMENT '消费客户',
  order_id INT COMMENT '订单ID',
  order_no VARCHAR(50) COMMENT '订单编号',
  product_code VARCHAR(50) COMMENT '商品编码',
  config VARCHAR(200) COMMENT '配置说明',
  amount DECIMAL(10,2) COMMENT '回款金额',
  cash_flow DECIMAL(10,2) COMMENT '日现金流量',
  payment_method ENUM('bank', 'wechat', 'alipay', 'cash') COMMENT '付款方式',
  payment_date DATE COMMENT '回款日期',
  bill_ids JSON COMMENT '冲抵的账单ID列表',
  remark TEXT COMMENT '备注',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (customer_id) REFERENCES customers(id),
  FOREIGN KEY (order_id) REFERENCES rental_orders(id)
);
```

#### 表10: sales (出售记录表)
```sql
CREATE TABLE sales (
  id INT PRIMARY KEY AUTO_INCREMENT,
  sale_no VARCHAR(50) UNIQUE NOT NULL COMMENT '出售单号',
  sale_date DATE COMMENT '出售日期',
  product_code VARCHAR(50) COMMENT '商品编码',
  standard_config VARCHAR(200) COMMENT '标准配置',
  modified_config VARCHAR(200) COMMENT '修改配置',
  quantity INT COMMENT '数量',
  sale_unit_price DECIMAL(10,2) COMMENT '出售单价',
  amount DECIMAL(10,2) COMMENT '金额',
  receivable_amount DECIMAL(10,2) COMMENT '应收金额',
  received_amount DECIMAL(10,2) COMMENT '已收金额',
  express_fee DECIMAL(10,2) DEFAULT 0 COMMENT '快递',
  handling_fee DECIMAL(10,2) DEFAULT 0 COMMENT '手续费',
  other_fee DECIMAL(10,2) DEFAULT 0 COMMENT '其他',
  total_cost DECIMAL(10,2) COMMENT '合计成本',
  summary VARCHAR(200) COMMENT '摘要',
  profit DECIMAL(10,2) GENERATED ALWAYS AS (received_amount - total_cost) STORED COMMENT '利润',
  customer VARCHAR(100) COMMENT '客户',
  payment_method VARCHAR(50) COMMENT '支付方式',
  remark TEXT COMMENT '备注',
  product_id INT COMMENT '成品ID(系统扩展)',
  device_no VARCHAR(50) COMMENT '设备编号(系统扩展)',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (product_id) REFERENCES products(id)
);
```

#### 表11: recycles (回收记录表)
```sql
CREATE TABLE recycles (
  id INT PRIMARY KEY AUTO_INCREMENT,
  recycle_no VARCHAR(50) UNIQUE NOT NULL COMMENT '回收单号',
  recycle_date DATE COMMENT '回收日期',
  recycler VARCHAR(50) COMMENT '回收人',
  customer VARCHAR(100) COMMENT '客户',
  item_type VARCHAR(50) COMMENT '类型',
  config VARCHAR(200) COMMENT '配置',
  quantity INT COMMENT '数量',
  amount DECIMAL(10,2) COMMENT '金额',
  payment_method VARCHAR(50) COMMENT '支付方式',
  remark TEXT COMMENT '备注',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

#### 表12: recycle_sales (回收产值表)
```sql
CREATE TABLE recycle_sales (
  id INT PRIMARY KEY AUTO_INCREMENT,
  sale_date DATE COMMENT '出售日期',
  category VARCHAR(50) COMMENT '类似',
  config VARCHAR(200) COMMENT '配置',
  recycle_info VARCHAR(200) COMMENT '回收信息',
  recycler VARCHAR(50) COMMENT '回收人',
  recycle_unit_price DECIMAL(10,2) COMMENT '回收单价',
  recycle_date DATE COMMENT '回收日期',
  seller VARCHAR(50) COMMENT '出售人',
  quantity INT COMMENT '数量',
  receivable_amount DECIMAL(10,2) COMMENT '应收金额',
  received_amount DECIMAL(10,2) COMMENT '已收金额',
  express_fee DECIMAL(10,2) DEFAULT 0 COMMENT '快递',
  handling_fee DECIMAL(10,2) DEFAULT 0 COMMENT '手续费',
  other_fee DECIMAL(10,2) DEFAULT 0 COMMENT '其他',
  total_cost DECIMAL(10,2) COMMENT '合计成本',
  summary VARCHAR(200) COMMENT '摘要',
  profit DECIMAL(10,2) COMMENT '利润',
  customer VARCHAR(100) COMMENT '客户',
  payment_method VARCHAR(50) COMMENT '支付方式',
  commission_amount DECIMAL(10,2) COMMENT '提成金额',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

#### 表13: scraps (报废记录表)
```sql
CREATE TABLE scraps (
  id INT PRIMARY KEY AUTO_INCREMENT,
  scrap_no VARCHAR(50) UNIQUE NOT NULL COMMENT '报废单号',
  scrap_date DATE COMMENT '报废日期',
  product_code VARCHAR(50) COMMENT '商品编码',
  standard_config VARCHAR(200) COMMENT '标准配置',
  quantity INT COMMENT '数量',
  summary VARCHAR(200) COMMENT '摘要',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

#### 表14: contracts (合同表)
```sql
CREATE TABLE contracts (
  id INT PRIMARY KEY AUTO_INCREMENT,
  contract_no VARCHAR(50) UNIQUE NOT NULL COMMENT '合同编号',
  customer_id INT NOT NULL COMMENT '客户ID',
  customer_name VARCHAR(100) COMMENT '客户名称',
  template_id INT COMMENT '模板ID',
  contract_data JSON COMMENT '合同字段数据',
  rental_items JSON COMMENT '租赁物明细',
  total_rent DECIMAL(10,2) COMMENT '总租金',
  deposit DECIMAL(10,2) COMMENT '押金',
  start_date DATE COMMENT '合同开始日期',
  end_date DATE COMMENT '合同结束日期',
  status ENUM('draft', 'signed', 'terminated') DEFAULT 'draft' COMMENT '状态',
  sign_date DATE COMMENT '签署日期',
  sign_image TEXT COMMENT '签名图片',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (customer_id) REFERENCES customers(id)
);
```

#### 表15: statements (对账单表)
```sql
CREATE TABLE statements (
  id INT PRIMARY KEY AUTO_INCREMENT,
  statement_no VARCHAR(50) UNIQUE NOT NULL COMMENT '对账单编号',
  customer_id INT NOT NULL COMMENT '客户ID',
  customer_name VARCHAR(100) COMMENT '客户名称',
  period_start DATE COMMENT '账期开始',
  period_end DATE COMMENT '账期结束',
  total_receivable DECIMAL(10,2) COMMENT '应收总额',
  total_paid DECIMAL(10,2) COMMENT '已收总额',
  outstanding DECIMAL(10,2) COMMENT '欠款金额',
  adjustment DECIMAL(10,2) DEFAULT 0 COMMENT '补差金额',
  refund_amount DECIMAL(10,2) DEFAULT 0 COMMENT '应退金额',
  next_due_date DATE COMMENT '下期付款日',
  next_due_amount DECIMAL(10,2) COMMENT '下期应付金额',
  usage_period VARCHAR(100) COMMENT '使用期间描述',
  payment_reminder TEXT COMMENT '付款提醒文案',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (customer_id) REFERENCES customers(id)
);
```

#### 表16: after_sale_records (售后记录表)
```sql
CREATE TABLE after_sale_records (
  id INT PRIMARY KEY AUTO_INCREMENT,
  device_id INT NOT NULL COMMENT '设备ID',
  device_no VARCHAR(50) COMMENT '设备编号',
  customer_id INT COMMENT '客户ID',
  issue_desc TEXT COMMENT '故障描述',
  solution TEXT COMMENT '处理方案',
  status ENUM('pending', 'processing', 'completed') DEFAULT 'pending' COMMENT '状态',
  reported_at DATETIME COMMENT '报修时间',
  completed_at DATETIME COMMENT '完成时间',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (device_id) REFERENCES devices(id)
);
```
```

---

## 四、接口设计规范

### 4.1 RESTful API 规范
- **基础路径**: `/api/v1`
- **响应格式**:
```json
{
  "code": 200,
  "message": "success",
  "data": {}
}
```

### 4.2 核心接口列表

#### 配件管理
- `POST /api/v1/parts` - 配件入库
- `GET /api/v1/parts` - 配件列表
- `GET /api/v1/parts/:id` - 配件详情
- `PUT /api/v1/parts/:id` - 更新配件
- `DELETE /api/v1/parts/:id` - 删除配件
- `GET /api/v1/parts/inventory` - 配件库存

#### 成品管理
- `POST /api/v1/products` - 成品装配
- `GET /api/v1/products` - 成品列表
- `GET /api/v1/products/:id` - 成品详情
- `PUT /api/v1/products/:id` - 更新成品
- `GET /api/v1/products/inventory` - 成品库存
- `POST /api/v1/products/generate-code` - 生成成品编码

#### 设备管理
- `POST /api/v1/devices` - 创建设备
- `GET /api/v1/devices` - 设备列表
- `GET /api/v1/devices/:id` - 设备详情
- `PUT /api/v1/devices/:id` - 更新设备
- `PUT /api/v1/devices/:id/status` - 更新设备状态
- `POST /api/v1/devices/:id/after-sale` - 添加售后记录

#### 租赁管理
- `POST /api/v1/rentals` - 创建租赁订单
- `GET /api/v1/rentals` - 租赁订单列表
- `GET /api/v1/rentals/:id` - 订单详情
- `PUT /api/v1/rentals/:id` - 更新订单
- `POST /api/v1/rentals/:id/return` - 退租
- `GET /api/v1/rentals/long-term` - 长租订单
- `GET /api/v1/rentals/short-term` - 短租订单

#### 财务管理
- `GET /api/v1/receivables` - 应收账款列表
- `POST /api/v1/receivables/generate` - 生成应收账款
- `PUT /api/v1/receivables/:id` - 更新账单状态
- `POST /api/v1/payments` - 回款登记
- `GET /api/v1/payments` - 回款记录
- `POST /api/v1/statements/generate` - 生成对账单
- `GET /api/v1/statements/:id/pdf` - 导出对账单PDF

#### 客户管理
- `POST /api/v1/customers` - 创建客户
- `GET /api/v1/customers` - 客户列表
- `GET /api/v1/customers/:id` - 客户详情
- `PUT /api/v1/customers/:id` - 更新客户
- `GET /api/v1/customers/:id/orders` - 客户订单
- `GET /api/v1/customers/:id/devices` - 客户设备

#### 报表
- `GET /api/v1/reports/inventory` - 进销存报表
- `GET /api/v1/reports/long-rental` - 长租统计
- `GET /api/v1/reports/short-rental` - 短租统计
- `GET /api/v1/reports/parts` - 配件查询报表
- `GET /api/v1/reports/sales` - 出售查询报表
- `GET /api/v1/reports/payments` - 回款统计
- `GET /api/v1/reports/receivables` - 应收账款报表
- `GET /api/v1/reports/customer-assets` - 客户资产报表

---

## 五、前端页面结构

### 5.1 布局结构
```
├── Layout (主布局)
│   ├── Header (顶部导航)
│   ├── Sidebar (侧边菜单)
│   └── Main (内容区)
```

### 5.2 路由结构
```javascript
const routes = [
  {
    path: '/parts',
    children: [
      { path: 'inbound', component: PartsInbound },
      { path: 'inventory', component: PartsInventory }
    ]
  },
  {
    path: '/products',
    children: [
      { path: 'assemble', component: ProductAssemble },
      { path: 'inventory', component: ProductInventory }
    ]
  },
  {
    path: '/devices',
    children: [
      { path: 'list', component: DeviceList },
      { path: 'detail/:id', component: DeviceDetail }
    ]
  },
  {
    path: '/rental',
    children: [
      { path: 'long-term', component: LongTermRental },
      { path: 'short-term', component: ShortTermRental }
    ]
  },
  {
    path: '/finance',
    children: [
      { path: 'receivables', component: Receivables },
      { path: 'payments', component: Payments },
      { path: 'statements', component: Statements }
    ]
  },
  {
    path: '/business',
    children: [
      { path: 'sales', component: Sales },
      { path: 'recycle', component: Recycle },
      { path: 'scrap', component: Scrap }
    ]
  },
  {
    path: '/customers',
    children: [
      { path: 'list', component: CustomerList },
      { path: 'detail/:id', component: CustomerDetail }
    ]
  },
  {
    path: '/contracts',
    component: ContractList
  },
  {
    path: '/reports',
    children: [
      { path: 'inventory', component: InventoryReport },
      { path: 'long-rental', component: LongRentalReport },
      { path: 'short-rental', component: ShortRentalReport },
      { path: 'parts', component: PartsReport },
      { path: 'sales', component: SalesReport },
      { path: 'payments', component: PaymentReport },
      { path: 'receivables', component: ReceivableReport },
      { path: 'customer-assets', component: CustomerAssetsReport }
    ]
  }
]
```

---

## 六、开发任务拆解

### 阶段1: 环境搭建 (30分钟)
- [ ] 初始化前端项目 (Vue3 + Vite + Element Plus)
- [ ] 初始化后端项目 (Node.js + Express)
- [ ] 配置数据库连接 (MySQL)
- [ ] 创建数据库表结构

### 阶段2: 核心模块开发 - P0优先级 (第1-2周)

#### 2.1 配件管理模块
- [ ] 配件入库登记表单（含费用自动计算）
- [ ] 配件库存列表（带预警显示）
- [ ] 配件CRUD接口
- [ ] Excel批量导入功能

#### 2.2 成品管理模块
- [ ] 成品装配页面（BOM组合）
- [ ] 配件选择组件
- [ ] 成品编码自动生成（按命名规则）
- [ ] 成品入库登记
- [ ] 成品库存管理

#### 2.3 设备实例管理模块
- [ ] 设备档案列表
- [ ] 设备编号自动生成（CD001递增）
- [ ] 设备状态流转管理
- [ ] 售后记录功能

#### 2.4 租赁业务管理模块
- [ ] 长租订单创建（多商品组合）
- [ ] 短租订单创建（特殊计费规则）
- [ ] 设备出库逻辑（状态变更+库存扣减）
- [ ] 退租逻辑（设备归还+状态恢复）

#### 2.5 应收账款与回款模块
- [ ] 应收账款自动生成（按期拆分）
- [ ] 回款登记
- [ ] 账单冲抵逻辑
- [ ] 逾期状态自动更新

### 阶段3: 辅助模块开发 - P1优先级 (第3周)
- [ ] 客户信息管理
- [ ] 客户对账单生成
- [ ] 出售业务管理
- [ ] 回收业务管理
- [ ] 报废业务管理
- [ ] 报表中心（进销存、租赁、回款、应收、配件查询、出售查询）

### 阶段4: 扩展模块开发 - P2优先级 (第4周)
- [ ] 合同管理（模板+自动填充）
- [ ] PDF导出（合同、对账单）
- [ ] 数据导入导出
- [ ] 权限管理系统

### 阶段5: 测试与优化 (持续)
- [ ] 功能测试
- [ ] 数据联动测试
- [ ] 界面优化
- [ ] Bug修复
- [ ] 性能优化

---

## 七、技术实现要点

### 7.1 成品编码自动生成算法
> 根据《命名规则》表配置，系统支持多种命名模式

```javascript
/**
 * 成品编码生成器
 * @param {Object} config - 配置信息
 * @param {string} config.category - 系列/类型(办公/设计/笔记本/一体机等)
 * @returns {string} 成品编码
 */
async function generateProductCode(config) {
  // 根据《命名规则》表确定前缀，如 b/s/sr/sg/lap/y 等
  const rule = await getNamingRule(config.category);
  const prefix = rule.prefix;

  // 获取下一个序号
  const nextSeq = await getNextSequence(prefix);

  return `${prefix}${nextSeq}`;
}

// 配件/显示器编码示例
function generateAccessoryCode(type, spec) {
  // fan4 / pw550 / ssd256 / nvme512 等按命名规则表生成
  return buildAccessoryCode(type, spec);
}
```

### 7.2 应收账款自动生成逻辑
```javascript
/**
 * 根据订单自动生成应收账款计划
 * @param {Object} order - 租赁订单
 * @returns {Array} 账单列表
 */
function generateReceivables(order) {
  const { start_date, end_date, payment_type, monthly_rent, order_items } = order;
  const bills = [];

  // 计算总月租金
  const totalMonthlyRent = order_items.reduce((sum, item) => {
    return sum + (item.monthly_rent * item.quantity);
  }, 0);

  let currentDate = new Date(start_date);
  const endDate = new Date(end_date);
  let periodNo = 1;

  // 付款周期（月）
  const interval = {
    'monthly': 1,
    'quarterly': 3,
    'half_yearly': 6,
    'daily': 0 // 按天计费单独处理
  }[payment_type];

  if (payment_type === 'daily') {
    // 短租按天计费，生成单笔账单
    const days = Math.ceil((endDate - currentDate) / (1000 * 60 * 60 * 24));
    bills.push({
      bill_no: `BILL-${order.order_no}-1`,
      order_id: order.id,
      order_no: order.order_no,
      customer_id: order.customer_id,
      customer_name: order.customer_name,
      period_no: 1,
      due_date: currentDate,
      amount: order.daily_rate * days,
      status: 'unpaid'
    });
  } else {
    // 长租按月/季/半年生成账单
    while (currentDate <= endDate) {
      const nextDueDate = new Date(currentDate);
      nextDueDate.setMonth(nextDueDate.getMonth() + interval);

      bills.push({
        bill_no: `BILL-${order.order_no}-${periodNo}`,
        order_id: order.id,
        order_no: order.order_no,
        customer_id: order.customer_id,
        customer_name: order.customer_name,
        period_no: periodNo,
        due_date: new Date(currentDate),
        amount: totalMonthlyRent * interval,
        status: 'unpaid',
        next_due_date: nextDueDate <= endDate ? nextDueDate : null
      });

      currentDate.setMonth(currentDate.getMonth() + interval);
      periodNo++;
    }
  }

  return bills;
}
```

### 7.3 库存联动更新逻辑
```javascript
/**
 * 租赁出库 - 设备状态变更 + 库存扣减
 */
async function rentOut(orderId) {
  const order = await getOrder(orderId);

  for (const item of order.order_items) {
    // 1. 更新成品库存
    const field = order.rental_type === 'long_term' ? 'long_rent_qty' : 'short_rent_qty';
    await updateProductInventory(item.product_id, {
      [field]: { increment: item.quantity }
    });

    // 2. 更新设备状态为已租
    for (const deviceNo of item.device_nos) {
      await updateDevice(deviceNo, {
        status: 'rented',
        customer_id: order.customer_id,
        order_id: order.id
      });
    }
  }
}

/**
 * 退租入库 - 设备归还 + 库存恢复
 */
async function returnRental(orderId, returnInfo) {
  const order = await getOrder(orderId);

  for (const item of order.order_items) {
    // 1. 更新成品库存
    const field = order.rental_type === 'long_term' ? 'long_rent_qty' : 'short_rent_qty';
    await updateProductInventory(item.product_id, {
      [field]: { decrement: item.quantity }
    });

    // 2. 更新设备状态
    for (const deviceNo of item.device_nos) {
      const deviceStatus = returnInfo.deviceStatus?.[deviceNo] || 'in_stock';
      await updateDevice(deviceNo, {
        status: deviceStatus, // in_stock / repairing / scrapped
        customer_id: null,
        order_id: null
      });
    }
  }

  // 3. 更新订单状态
  await updateOrder(orderId, {
    status: 'returned',
    actual_return_date: new Date()
  });
}

/**
 * 配件装机扣减
 */
async function assembleProduct(bomParts) {
  for (const part of bomParts) {
    await updatePartsInventory(part.part_id, {
      used_qty: { increment: part.quantity }
    });
  }
}
```

### 7.4 回款冲抵逻辑
```javascript
/**
 * 回款冲抵应收账款
 * @param {Object} payment - 回款信息
 * @param {Array} billIds - 要冲抵的账单ID列表
 */
async function applyPayment(payment, billIds) {
  let remainingAmount = payment.amount;
  const appliedBills = [];

  for (const billId of billIds) {
    if (remainingAmount <= 0) break;

    const bill = await getReceivable(billId);
    const unpaidAmount = bill.amount - bill.paid_amount;

    if (unpaidAmount <= 0) continue;

    const applyAmount = Math.min(remainingAmount, unpaidAmount);

    await updateReceivable(billId, {
      paid_amount: { increment: applyAmount },
      status: applyAmount >= unpaidAmount ? 'paid' : 'unpaid'
    });

    remainingAmount -= applyAmount;
    appliedBills.push({ bill_id: billId, amount: applyAmount });
  }

  // 记录回款明细
  await createPayment({
    ...payment,
    bill_ids: appliedBills
  });
}
```

---

## 八、验收标准

### 8.1 功能完整性
- [ ] 配件入库、库存查询正常（含预警功能）
- [ ] 成品装配、编码生成正常（按命名规则）
- [ ] 设备档案、状态管理正常（生命周期追踪）
- [ ] 长租/短租订单创建、出库、退租正常
- [ ] 应收账款自动生成、回款冲抵正常
- [ ] 客户管理、对账单生成正常
- [ ] 出售/回收/报废记录正常
- [ ] 报表数据准确

### 8.2 数据准确性
- [ ] 库存数量计算准确（期初+入库-使用-出售-报废）
- [ ] 成本核算准确（单价+运输费+手续费+其他费用）
- [ ] 应收账款金额准确（按期自动拆分）
- [ ] 回款冲抵逻辑正确
- [ ] 进销存报表数据一致

### 8.3 用户体验
- [ ] 界面布局合理
- [ ] 操作流程顺畅
- [ ] 表单验证完善
- [ ] 错误提示友好
- [ ] 搜索筛选功能完善

---

## 九、后续优化方向

### 9.1 性能优化
- 数据库索引优化
- 分页查询优化
- 缓存机制

### 9.2 功能增强
- 权限管理系统（角色+权限配置）
- 操作日志记录（审计追踪）
- 数据导入导出（Excel批量处理）
- 高级报表分析（图表+趋势）
- 消息提醒（账单到期、库存预警）

### 9.3 用户体验
- 响应式布局
- 快捷键支持
- 批量操作
- 智能提醒
- 数据看板

---

## 十、附录

### 10.1 命名规则对照表（来源：命名规则Excel表）

**常见类型与命名规则**
| 类型 | 示例编码 | 规则说明 |
|---------|---------|---------|
| 机箱 | itx/atx/matx | itx迷你机箱、matx中箱、atx大箱 |
| 电源 | pw250/pw400/pw450/pw550/pw650 | 字母pw解释为：电源通配符；后缀数字解释为额定功率 |
| 散热 | fan/fan2/fan4/fan6 | 字母fan解释为：风扇通配符；后缀数字指热管数，无热管则不记录 |
| 主板 | h310/h610/b760 | 主板以各自实际芯片组为标准单位通配符 |
| cpu | u12400/u9400 | 字母u解释为：cpu通配符；后续数字以实际cpu型号标准记录 |
| 内存 | d3_8/d4_8/d4_16 | d3为ddr3内存通配符；ddr4同理；以下划线间隔接容量大小 |
| 显卡 | gtx1060/gtx1660/rtx3060/rtx3050 | 显卡以各自实际通用型号为标准单位 |
| 硬盘 | hdd500/hdd1024/ssd256/ssd500/nvme256/nvme512 | hdd指机械硬盘，ssd指2.5寸固态，nvme指m2协议；容量以m为单位，如1T写为1024 |
| 笔记本 | lap_品牌+处理器型号 | 笔记本通配符为lap_品牌+处理器数字型号 |
| 一体机 | y35 | 字母y解释为一体机通配符，后缀数字指代cpu代际/系列 |
| diy兼容机 | b93/b95/sr125/sg125/b12g | b为办公主机，s为设计/游戏；sr为设计+rtx，sg为设计+gtx；后缀按cpu代际/系列 |

**系列定价参考**
| 系列 | 编号 | 配置 | 参考定价(元/月) |
|---------|---------|---------|------|
| 办公系列 | b43 | i3四代 or 赛扬3930/8g/ssd256 | 70 |
| 办公系列 | b45 | i5四代/8g/ssd256 | 80 |
| 办公系列 | y35 | i5三代/8g/ssd256/24寸 | 60 |
| 设计系列 | sg95 | i5八代 or 九代/16g/ssd256/gtx1066(可逐步售出淘汰) | 150 |
| 设计系列 | sg123 | i3 12100f/32g/nvme512/gtx1060 | 180 |
| 设计系列 | sg125 | i3 12400 or 12400f/32g/nvme512/gtx1660t | 260 |
| 笔记本系列 | lap_t420 | u2520m/d3_8/ssd120/14寸(可逐步售出淘汰) | 40 |
| 笔记本系列 | lap_dell5490 | u8350u/8g/nvme256/14寸 | 80 |
| 笔记本系列 | lap_hp840 | u8350u/8g/nvme256/14寸 | 100 |

### 10.2 计费规则详解
| 计费方式 | 说明 | 计算公式 | 示例 |
|---------|------|---------|------|
| 月付 | 每月支付一次 | 月租金 × 1 | 月租500元，每月支付500元 |
| 季付 | 每季度支付一次 | 月租金 × 3 | 月租500元，每季度支付1500元 |
| 半年付 | 每半年支付一次 | 月租金 × 6 | 月租500元，每半年支付3000元 |
| 按天计费 | 按实际天数 | 日租金 × 天数 | 日租20元，租30天支付600元 |
| 租几送几 | 租N月送M月 | 月租金 × N | 租3送1，支付1500元使用4个月 |
| 补差 | 升级配置补差价 | (新租金-原租金) × 剩余月数 | i5升i7，月差200元，剩余6月补1200元 |

### 10.3 设备状态流转
```
┌─────────┐    装机入库    ┌─────────┐
│  配件   │ ─────────────> │  成品   │
└─────────┘                └────┬────┘
                                │
                          创建设备实例
                                │
                                v
                         ┌─────────┐
                         │  在库   │ <──────────────┐
                         └────┬────┘                │
                              │                     │
                          出租出库              退租入库
                              │                     │
                              v                     │
                         ┌─────────┐                │
                         │  已租   │ ───────────────┘
                         └────┬────┘
                              │
                    ┌─────────┼─────────┐
                    │         │         │
                    v         v         v
               ┌────────┐ ┌──────┐ ┌──────┐
               │ 维修中 │ │ 报废 │ │ 出售 │
               └────────┘ └──────┘ └──────┘
```

### 10.4 Excel表对应关系
| 系统模块 | 对应Excel表 |
|---------|------------|
| 配件管理 | 配件库 |
| 成品管理 | 成品库、命名规则 |
| 设备管理 | 二级页面 |
| 长租管理 | 长租产值 |
| 短租管理 | 短租产值 |
| 应收账款 | 应收账款 |
| 回款管理 | 回款产值 |
| 客户对账 | 客户对账单 |
| 出售管理 | 出售产值、出售查询 |
| 回收管理 | 回收表 |
| 报废管理 | 报废库 |
| 客户管理 | 客户 |
| 合同管理 | 可易租订单表 |
| 报表中心 | 进销存查询、长租查询、短租查询、配件查询 |
| 系统内部 | 辅助 |

---

**文档版本**: v2.1
**创建日期**: 2024年
**最后更新**: 2024年
**负责人**: 开发团队
**变更记录**:
- v1.0: 初始版本
- v2.0: 完善字段定义，补充Excel对照关系，增加技术实现细节
- v2.1: 对齐DEMO.xlsm表结构，补充报表与字段映射
