import type { LegalTranslation } from './types';

export default {
  "ui": {
    "pageTitle": "条款、规则与法律声明",
    "description": "查看适用于 WeirdChess 的用户协议、公平对弈规则、隐私政策和开源许可证。",
    "versionLine": "版本 {version} · 更新于 {date}",
    "tabsLabel": "法律信息分类",
    "summaryLabel": "要点速览",
    "effectiveLine": "自 {date} 起生效 · 适用于注册账号和访客模式。",
    "guide": "查看游戏指南",
    "settings": "返回设置"
  },
  "sections": {
    "terms": {
      "label": "使用条款",
      "shortLabel": "条款",
      "title": "使用条款与用户协议",
      "subtitle": "本条款适用于所有使用 WeirdChess 的玩家，包括访客和注册用户。",
      "summary": [
        "访问 WeirdChess、体验访客模式或创建账号，即表示你确认已阅读并同意本条款。",
        "Wpoint、棋盘皮肤和装饰道具均为游戏内虚拟内容，不具有现金价值。",
        "WeirdChess 有权更新功能、调整各模式的平衡性，或处理违反公平对弈规则的账号。"
      ]
    },
    "rules": {
      "label": "公平对弈规则",
      "shortLabel": "公平对弈",
      "title": "社区规则与公平对弈",
      "subtitle": "这些规则旨在为经典国际象棋和 WeirdChess 玩家维护公平、透明的对弈环境。",
      "summary": [
        "与其他玩家对弈时，不得使用国际象棋引擎、自动下棋程序或提供走法建议的软件。",
        "禁止恶意拖延、反复故意退出对局、操纵比赛结果，或故意降低 Elo 等级分（压分）。",
        "如果对局完整性检查系统发现作弊，可能取消对局结果、扣除等级分或封禁账号。"
      ]
    },
    "privacy": {
      "label": "隐私政策",
      "shortLabel": "隐私",
      "title": "隐私政策与数据隐私",
      "subtitle": "了解哪些数据保存在服务器，哪些只保存在你的浏览器。",
      "summary": [
        "WeirdChess 仅保存维持账号、Elo 排名、对局记录及 Wpoint 钱包和皮肤功能所需的数据。",
        "界面、音效、语言偏好和访客进度通过 localStorage 保存在你的设备上。",
        "我们不会出售或出租你的个人信息，也不会出于广告目的向第三方分享这些信息。"
      ]
    },
    "licenses": {
      "label": "许可证与版权",
      "shortLabel": "许可证",
      "title": "许可协议与开源组件",
      "subtitle": "查看 WeirdChess 使用的核心技术、国际象棋引擎和字体的版权信息。",
      "summary": [
        "Stockfish 引擎通过 Web Worker 完全在浏览器中运行，适用 GNU GPL v3.0。",
        "Pixelify Sans、VT323 和 Be Vietnam Pro 字体按 SIL Open Font License 1.1 分发。",
        "其他开源网页界面库按其各自的 MIT 或 BSD 许可证使用。"
      ]
    }
  },
  "articles": {
    "terms-1": {
      "heading": "第 1 条　适用范围与接受条款",
      "body": [
        "WeirdChess 提供可在浏览器中使用的经典国际象棋、WeirdChess 模式（隐藏技能、法术卡牌及天气）、Stockfish 人机对弈、课程、战术题和对局分析。",
        "继续使用网站或点击创建账号，即表示你同意遵守本使用条款及配套的社区规则。"
      ]
    },
    "terms-2": {
      "heading": "第 2 条　账号与访客模式",
      "body": [
        "在访客模式（/guest）下，无需注册即可在功能受限的情况下与电脑对弈，或在同一设备上双人对弈。进度会暂时保存在浏览器本地。",
        "注册后，你有责任妥善保管自己的电子邮箱和密码。不得以任何形式共享或买卖账号。",
        "不得创建多个小号来不当获取 Wpoint、操纵 Elo 等级分或规避系统处罚。"
      ]
    },
    "terms-3": {
      "heading": "第 3 条　虚拟道具：Wpoint、皮肤与商城交易",
      "body": [
        "Wpoint 以及商城里的棋盘皮肤、棋子皮肤和特效均为数字道具，仅供在 WeirdChess 内使用。",
        "虚拟道具在现实中不具有货币价值，不得在账号之间转让，也不可兑换现金。",
        "使用 Wpoint 解锁皮肤后，一旦系统确认皮肤已归入你的账号，交易即告完成，不可撤销。"
      ]
    },
    "terms-4": {
      "heading": "第 4 条　知识产权",
      "body": [
        "像素风界面、独家皮肤、WeirdChess 技能设计、卡牌系统和应用源代码归 WeirdChess 项目所有，「许可证」中列明的开源组件除外。",
        "未经书面许可，不得为商业目的复制或重新分发专有美术或音频素材。"
      ]
    },
    "terms-5": {
      "heading": "第 5 条　服务变更、维护与终止",
      "body": [
        "为维持稳定的游戏体验，我们可能升级服务、暂停服务进行维护、调整 WeirdChess 的平衡规则或更改商城内容。",
        "严重违反使用条款或公平对弈规则的账号，可能被取消参加排位赛的资格，或被永久封禁。"
      ]
    },
    "rules-1": {
      "heading": "第 1 条　反作弊与外部辅助",
      "body": [
        "网站内置的 Stockfish 引擎仅限本地训练使用，包括人机对弈、教练、课程、战术题及赛后分析。",
        "在所有在线排位赛和非排位对局中，不得使用引擎、外部开局表或自动脚本，也不得请他人代下。"
      ]
    },
    "rules-2": {
      "heading": "第 2 条　体育精神与恶意破坏对局",
      "body": [
        "明显处于败势时，不得故意拖到计时结束。如想结束对局，请使用认输按钮。",
        "不得与他人互刷胜负，也不得故意速败压低 Elo 等级分，以便匹配较弱的对手。"
      ]
    },
    "rules-3": {
      "heading": "第 3 条　显示名称与文明行为",
      "body": [
        "显示名称（3–20 个字符）不得含有辱骂、仇恨或违法内容，也不得冒充管理员。",
        "发现显示名称不当时，我们有权要求改名或将名称重置为默认值。"
      ]
    },
    "rules-4": {
      "heading": "第 4 条　审查与处理措施",
      "body": [
        "系统会核查排位赛的走法完整性及服务器上的计时记录。",
        "系统可能视违规程度采取以下处理：（1）警告并取消对局结果；（2）暂时限制排位匹配；（3）永久封禁账号。"
      ]
    },
    "privacy-1": {
      "heading": "第 1 条　服务器上的账号数据（Supabase）",
      "body": [
        "注册时，系统会保存用于验证的电子邮箱地址、显示名称、Elo 等级分、对局记录、战术题和课程进度、Wpoint 余额及已拥有的皮肤列表。",
        "密码由 Supabase Auth 通过单向哈希处理；运营人员无法查看你的原始密码。"
      ]
    },
    "privacy-2": {
      "heading": "第 2 条　浏览器本地数据（localStorage）",
      "body": [
        "日间或夜间主题、语言、音效包、动画设置、Weird 模式技能配置及活动已读状态等设置，均直接保存在你的浏览器中。",
        "使用访客模式（/guest）时，临时进度仅保存在当前设备。清除浏览器数据后，进度将丢失。"
      ]
    },
    "privacy-3": {
      "heading": "第 3 条　数据用途与保护",
      "body": [
        "数据仅用于匹配对手、同步学习进度、维护 Elo 评分公平、防止恶意注册和恢复登录会话。",
        "我们在数据库中使用行级访问控制（RLS），各账号只能在获准范围内读取或写入数据。"
      ]
    },
    "privacy-4": {
      "heading": "第 4 条　你对数据的权利",
      "body": [
        "你可以随时在设置中查看对局记录、更改显示或音效设置，或退出登录。",
        "如需永久删除账号及相关个人数据，可以通过项目的支持渠道提出申请。"
      ]
    },
    "licenses-1": {
      "heading": "第 1 条　Stockfish 国际象棋引擎（GNU GPL v3.0）",
      "body": [
        "人机对弈、教练、课程和对局分析所用的 Stockfish 已编译为 WebAssembly/JS，直接在浏览器中运行。",
        "Stockfish 是按 GNU 通用公共许可证第 3 版（GPL-3.0）发布的自由开源软件。"
      ]
    },
    "licenses-2": {
      "heading": "第 2 条　字体（SIL OFL 1.1）",
      "body": [
        "WeirdChess 按 SIL Open Font License 1.1 使用 Pixelify Sans、VT323（支持越南语像素字符）和 Be Vietnam Pro。",
        "字体许可证副本随应用保存在静态资源目录（/ui/fonts/）。"
      ]
    },
    "licenses-3": {
      "heading": "第 3 条　应用基础库",
      "body": [
        "应用按各自的开源许可证使用 React、React Router、chess.js、Vite 和 Supabase JS Client。"
      ]
    },
    "licenses-4": {
      "heading": "第 4 条　联系方式与版权致谢",
      "body": [
        "宠物皮肤的两段将军音效取材于 Wikimedia Commons：车的音效来自 Amada44 的 “Barking of a dog 2”，马的音效来自 ZooFari 的 “Nymphicus hollandicus call”。素材经过剪辑、变速、滤波和音量调整。",
        "这两段改编音效以 CC BY-SA 3.0（https://creativecommons.org/licenses/by-sa/3.0/）分享。原始素材和录音链接见 /audio/sfx/skins/SOURCES.md。",
        "如需反馈条款、举报违反公平对弈规则的行为或咨询版权事项，请通过 WeirdChess 官方代码仓库直接联系开发团队。"
      ]
    }
  }
} satisfies LegalTranslation;
