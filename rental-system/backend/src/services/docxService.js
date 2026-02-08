const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  WidthType, AlignmentType, BorderStyle, HeadingLevel
} = require('docx');
const PizZip = require('pizzip');
const fs = require('fs');
const path = require('path');

// 乙方（出租方）固定信息默认值 —— 创建合同和导出时兜底使用
const PARTY_B_DEFAULTS = {
  party_b_name: '成都可易租科技有限公司',
  party_b_credit_code: '91510104MA6CWHHT8T',
  party_b_contact: '17755664423',
  party_b_address: '成都市锦江区A科技园区1504',
  bank_name: '招商银行成都分行双楠支行',
  bank_account: '128908645610301',
};

/**
 * 生成长租合同Word文档
 */
async function generateLongTermContract(contract) {
  const doc = new Document({
    sections: [{
      properties: {},
      children: [
        // 标题
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [new TextRun({ text: '可易租租赁服务合同', bold: true, size: 32 })]
        }),
        // 合同编号
        new Paragraph({
          alignment: AlignmentType.RIGHT,
          children: [new TextRun({ text: `合同编号: ${contract.contract_no}`, size: 22 })]
        }),
        new Paragraph({ children: [] }),
        // 甲方信息
        new Paragraph({ children: [new TextRun({ text: `甲方（承租方）：${contract.party_a_name || ''}`, size: 22 })] }),
        new Paragraph({ children: [new TextRun({ text: `信用代码：${contract.party_a_credit_code || ''}`, size: 22 })] }),
        new Paragraph({ children: [new TextRun({ text: `经办人（电话）：${contract.party_a_contact || ''} ${contract.party_a_phone || ''}`, size: 22 })] }),
        new Paragraph({ children: [new TextRun({ text: `身份证：${contract.party_a_id_card || ''}`, size: 22 })] }),
        new Paragraph({ children: [new TextRun({ text: `地址：${contract.party_a_address || ''}`, size: 22 })] }),
        new Paragraph({ children: [] }),
        // 乙方信息
        new Paragraph({ children: [new TextRun({ text: `乙方（出租方）：${contract.party_b_name || PARTY_B_DEFAULTS.party_b_name}`, size: 22 })] }),
        new Paragraph({ children: [new TextRun({ text: `信用代码：${contract.party_b_credit_code || PARTY_B_DEFAULTS.party_b_credit_code}`, size: 22 })] }),
        new Paragraph({ children: [new TextRun({ text: `联系方式：${contract.party_b_contact || PARTY_B_DEFAULTS.party_b_contact}`, size: 22 })] }),
        new Paragraph({ children: [new TextRun({ text: `地址：${contract.party_b_address || PARTY_B_DEFAULTS.party_b_address}`, size: 22 })] }),
        new Paragraph({ children: [] }),
        // 合同正文
        new Paragraph({ children: [new TextRun({ text: '经甲乙双方友好协商，本着平等、互利的原则，依据《中华人民共和国民法典》及相关法律法规规定，为明确甲乙双方权利义务，双方协商一致，就电脑租赁事宜，签订本合同，以资共同遵守。', size: 22 })] }),
        new Paragraph({ children: [] }),
        // 第一条
        new Paragraph({ children: [new TextRun({ text: '第一条 租赁物详情及租赁期限', bold: true, size: 22 })] }),
        new Paragraph({ children: [new TextRun({ text: '1. 租赁物型号、数量、租金等详见《可易租租赁服务订单表》。合同履行期间甲方如需变更或新增租赁物型号或数量，需及时联系乙方另行签订《可易租租赁服务订单表》。', size: 22 })] }),
        new Paragraph({ children: [new TextRun({ text: '2. 租赁期限：实际租期以《可易租租赁服务订单表》记载为准。', size: 22 })] }),
        new Paragraph({ children: [] }),
        // 第二条
        new Paragraph({ children: [new TextRun({ text: '第二条 付款方式', bold: true, size: 22 })] }),
        new Paragraph({ children: [new TextRun({ text: '乙方接受现金支付、银行转账、微信或支付宝方式支付租金。具体付款方式详见《可易租租赁服务订单表》。', size: 22 })] }),
        new Paragraph({ children: [new TextRun({ text: '乙方银行账户信息如下：', size: 22 })] }),
        new Paragraph({ children: [new TextRun({ text: `开户名称：${contract.party_b_name || PARTY_B_DEFAULTS.party_b_name}`, size: 22 })] }),
        new Paragraph({ children: [new TextRun({ text: `开户银行：${contract.bank_name || PARTY_B_DEFAULTS.bank_name}`, size: 22 })] }),
        new Paragraph({ children: [new TextRun({ text: `银行账号：${contract.bank_account || PARTY_B_DEFAULTS.bank_account}`, size: 22 })] }),
        new Paragraph({ children: [] }),
        // 第三条至第九条（简化）
        new Paragraph({ children: [new TextRun({ text: '第三条 租赁物的保管和维修', bold: true, size: 22 })] }),
        new Paragraph({ children: [new TextRun({ text: '1. 租赁期间,甲方应对租赁物妥善保管、合理使用，如因甲方保管不善、使用不当等甲方过错造成租赁物毁损灭失的，甲方应按《可易租租赁服务订单表》中记载的租赁物价值进行赔偿。', size: 22 })] }),
        new Paragraph({ children: [new TextRun({ text: '2. 租赁期间，租赁物出现硬件故障、系统故障，乙方提供免费上门更换或维修服务。', size: 22 })] }),
        new Paragraph({ children: [] }),
        // 签署区域
        new Paragraph({ children: [] }),
        new Paragraph({ children: [] }),
        new Paragraph({ children: [new TextRun({ text: '甲方（承租方）签字或盖章：                    乙方（出租方）签字或盖章：', size: 22 })] }),
        new Paragraph({ children: [] }),
        new Paragraph({ children: [new TextRun({ text: `签订日期：${contract.sign_date || ''}`, size: 22 })] }),
      ]
    }]
  });

  return await Packer.toBuffer(doc);
}

/**
 * 生成租赁服务订单表Word文档
 */
async function generateOrderForm(order, contract, items) {
  // 构建商品明细表格行
  const tableRows = [
    // 表头
    new TableRow({
      children: ['序号', '类型及价值', '数量（台）', '单价（元/台/月）', '付款方式', '租金（元）', '押金（元）'].map(text =>
        new TableCell({
          children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text, bold: true, size: 20 })] })],
          width: { size: 14, type: WidthType.PERCENTAGE }
        })
      )
    })
  ];

  // 商品明细
  let totalRent = 0, totalDeposit = 0;
  items.forEach((item, index) => {
    totalRent += parseFloat(item.rent) || 0;
    totalDeposit += parseFloat(item.deposit) || 0;
    tableRows.push(new TableRow({
      children: [
        String(index + 1), item.device_type || '', String(item.quantity || 1),
        String(item.unit_price || ''), item.payment_type || '',
        String(item.rent || ''), String(item.deposit || '')
      ].map(text => new TableCell({
        children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text, size: 20 })] })]
      }))
    }));
  });

  // 合计行
  tableRows.push(new TableRow({
    children: [
      new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: '合计（元）', bold: true, size: 20 })] })], columnSpan: 5 }),
      new TableCell({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: String(totalRent), size: 20 })] })] }),
      new TableCell({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: String(totalDeposit), size: 20 })] })] })
    ]
  }));

  const doc = new Document({
    sections: [{
      properties: {},
      children: [
        new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: '成都可易租科技有限公司', bold: true, size: 28 })] }),
        new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: `合同编号：${contract?.contract_no || ''}`, size: 22 })] }),
        new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: '可易租租赁服务订单表', bold: true, size: 28 })] }),
        new Paragraph({ children: [] }),
        new Paragraph({ children: [new TextRun({ text: `收货主体: ${order.receiver_name || ''}`, size: 22 })] }),
        new Paragraph({ children: [new TextRun({ text: `交付地址: ${order.delivery_address || ''}`, size: 22 })] }),
        new Paragraph({ children: [new TextRun({ text: `租赁期限: ${order.rental_period || ''}`, size: 22 })] }),
        new Paragraph({ children: [new TextRun({ text: `联 系 人: ${order.contact_person || ''}`, size: 22 })] }),
        new Paragraph({ children: [new TextRun({ text: `联系电话: ${order.contact_phone || ''}`, size: 22 })] }),
        new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: `订单编号: ${order.order_no}`, size: 22 })] }),
        new Paragraph({ children: [] }),
        // 商品明细表格
        new Table({ rows: tableRows, width: { size: 100, type: WidthType.PERCENTAGE } }),
        new Paragraph({ children: [] }),
        new Paragraph({ children: [new TextRun({ text: `总额（元）：${order.total_amount || (totalRent + totalDeposit)}`, bold: true, size: 22 })] }),
        new Paragraph({ children: [] }),
        new Paragraph({ children: [new TextRun({ text: `付款说明：${order.payment_desc || ''}`, size: 20 })] }),
        new Paragraph({ children: [] }),
        new Paragraph({ children: [new TextRun({ text: `本订单表为《可易租租赁服务合同》（合同编号: ${contract?.contract_no || ''} ）下租赁设备订单表，租期届满后如无退租情况则自动按每年延长租期，基于本订单表已产生的租金及相关费用不受影响。`, size: 20 })] }),
        new Paragraph({ children: [] }),
        new Paragraph({ children: [new TextRun({ text: `以上租金为${order.is_tax_included ? '☑含税☐不含税' : '☐含税☑不含税'}租金，税率：${order.tax_rate || 1}%，期间如遇国家税率政策调整，根据含税金额按照最新税率开票。`, size: 20 })] }),
        new Paragraph({ children: [] }),
        new Paragraph({ children: [new TextRun({ text: '本订单表盖章或签字后，视为乙方已履行租赁设备服务，甲方确认无误验收完成。', size: 20 })] }),
        new Paragraph({ children: [] }),
        new Paragraph({ children: [] }),
        new Paragraph({ children: [new TextRun({ text: '甲方（承租方）签字或盖章：                    乙方（出租方）签字或盖章：', size: 22 })] }),
        new Paragraph({ children: [new TextRun({ text: `签 收 人：${order.sign_person || ''}`, size: 22 })] }),
        new Paragraph({ children: [new TextRun({ text: `签订日期：${order.sign_date || ''}`, size: 22 })] }),
      ]
    }]
  });

  return await Packer.toBuffer(doc);
}

/**
 * 基于 合同.docx 模板生成合同文档
 * 模板中甲乙方信息使用两列表格 + {{占位符}}，代码只做简单字符串替换。
 */
async function generateContractFromTemplate(contract) {
  const templatePath = path.resolve(__dirname, '../../../../合同.docx');
  if (!fs.existsSync(templatePath)) {
    throw new Error('合同模板文件不存在: 合同.docx');
  }

  const templateContent = fs.readFileSync(templatePath);
  const zip = new PizZip(templateContent);
  let xml = zip.file('word/document.xml').asText();

  function escapeXml(str) {
    if (!str) return '';
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
  }

  // 占位符 → 实际值映射
  const replacements = {
    '{{contract_no}}':           contract.contract_no || '',
    '{{party_a_name}}':          contract.party_a_name || '',
    '{{party_a_credit_code}}':   contract.party_a_credit_code || '',
    '{{party_a_contact_phone}}': `${contract.party_a_contact || ''} ${contract.party_a_phone || ''}`.trim(),
    '{{party_a_id_card}}':       contract.party_a_id_card || '',
    '{{party_a_address}}':       contract.party_a_address || '',
    '{{party_b_name}}':          contract.party_b_name || PARTY_B_DEFAULTS.party_b_name,
    '{{party_b_credit_code}}':   contract.party_b_credit_code || PARTY_B_DEFAULTS.party_b_credit_code,
    '{{party_b_contact}}':       contract.party_b_contact || PARTY_B_DEFAULTS.party_b_contact,
    '{{party_b_address}}':       contract.party_b_address || PARTY_B_DEFAULTS.party_b_address,
    '{{bank_holder}}':           contract.party_b_name || PARTY_B_DEFAULTS.party_b_name,
    '{{bank_name}}':             contract.bank_name || PARTY_B_DEFAULTS.bank_name,
    '{{bank_account}}':          contract.bank_account || PARTY_B_DEFAULTS.bank_account,
  };

  for (const [placeholder, value] of Object.entries(replacements)) {
    xml = xml.split(placeholder).join(escapeXml(value));
  }

  zip.file('word/document.xml', xml);
  return zip.generate({ type: 'nodebuffer' });
}

module.exports = { generateLongTermContract, generateOrderForm, generateContractFromTemplate, PARTY_B_DEFAULTS };
