export type UserAction = 'warn' | 'ban' | 'unban' | 'credit';

export interface ActionMeta {
  title: string;
  description: string;
  templates: string[];
  reasonLabel: string;
  confirmText: string;
  notify: { title: string; content: string } | null;
}

export const USER_ACTION_META: Record<UserAction, ActionMeta> = {
  warn: {
    title: '发送警告',
    description: '警告会以站内通知形式发送给用户，并写入操作日志，不计入信用分。',
    templates: ['发布信息与实际不符', '沟通态度不当', '多次爽约未完成', '疑似虚假交易'],
    reasonLabel: '警告原因',
    confirmText: '发送警告',
    notify: {
      title: '收到一条平台警告',
      content: '原因：{原因}\n请注意遵守《校园委托平台规则》，多次违规将影响信用分与账号使用。',
    },
  },
  ban: {
    title: '封禁账号',
    description: '封禁期间用户无法发布委托与接单，可随时手动解封。',
    templates: ['发布违规内容', '恶意接单不履约', '引导站外交易', '多次被举报且核实'],
    reasonLabel: '封禁原因',
    confirmText: '确认封禁',
    notify: {
      title: '账号被封禁',
      content: '你的账号因「{原因}」被封禁 {时长} 天，期间无法发布与接单，如有异议可联系客服申诉。',
    },
  },
  unban: {
    title: '解除封禁',
    description: '解封后用户可立即恢复发布与接单，请确认申诉材料已核实。',
    templates: ['申诉材料已核实', '误封，系统判定异常', '处罚期满提前解封'],
    reasonLabel: '解封原因',
    confirmText: '确认解封',
    notify: {
      title: '账号已解封',
      content: '你的账号已解除封禁，可以正常发布委托与接单了，请遵守平台规则。',
    },
  },
  credit: {
    title: '调整信用分',
    description: '信用分范围 0–150，调整会同步影响用户的接单优先级。',
    templates: ['爽约未完成任务', '主动配合处理纠纷', '虚假信息被核实', '优质服务奖励'],
    reasonLabel: '调整原因',
    confirmText: '确认调整',
    notify: null,
  },
};
