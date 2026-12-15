"""Generate sibling static locales from the Vietnamese launch page; run with --check in CI."""
import argparse
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1] / "public" / "gioi-thieu"
# Source fragment, US English, German, Simplified Chinese, Traditional Chinese.
# en-GB deliberately shares neutral copy; regional overrides are listed below.
TEXT = [
("Xem một tình huống Đá Lửa từ ván WeirdChess thật và khám phá cờ vua có kỹ năng, thẻ bài và thời tiết.",
 "Watch a Fire Rock strike in a real WeirdChess game, and discover chess with abilities, cards, and changing weather.",
 "Sieh dir einen Feuerbrocken-Einschlag in einer echten WeirdChess-Partie an: Schach mit Fähigkeiten, Karten und wechselndem Wetter.",
 "重看一局 WeirdChess 中的火山飞石，体验加入棋子技能、卡牌和天气的国际象棋。",
 "重看一場 WeirdChess 對局中的火岩，認識加入棋子技能、卡牌和天氣變化的西洋棋。"),
("WeirdChess · Giới thiệu dự án", "WeirdChess | About the game", "WeirdChess | Über das Spiel", "WeirdChess｜游戏介绍", "WeirdChess｜遊戲介紹"),
("Đến nội dung", "Skip to content", "Zum Inhalt", "跳至主要内容", "跳至主要內容"),
("WeirdChess, về đầu trang", "WeirdChess, back to top", "WeirdChess, nach oben", "WeirdChess，返回顶部", "WeirdChess，回到頁首"),
("Điều hướng chính", "Main navigation", "Hauptnavigation", "主导航", "主要導覽"),
('>Lối chơi</a>', '>How to play</a>', '>Spielweise</a>', '>玩法</a>', '>玩法</a>'),
('>Giao diện</a>', '>Board themes</a>', '>Brettdesigns</a>', '>棋盘主题</a>', '>棋盤造型</a>'),
('>Liên hệ</a>', '>Contact</a>', '>Kontakt</a>', '>联系</a>', '>聯絡</a>'),
("Khi bàn cờ <span>cũng ra đòn</span>", "When the board <span>strikes back</span>", "Wenn das Brett <span>zurückschlägt</span>", "当棋盘也会<span>出招</span>", "當棋盤也會<span>出招</span>"),
("Trong WeirdChess, thời tiết có thể khiến một ô đang an toàn trở thành ô nguy hiểm. Bạn còn phải tính kỹ năng của quân và những lá bài đối thủ có thể dùng.",
 "In WeirdChess, the weather can turn a safe square into a hazard. You also have to account for piece abilities and the cards your opponent could play.",
 "In WeirdChess kann das Wetter ein sicheres Feld zur Gefahrenzone machen. Behalte auch die Fähigkeiten der Figuren und die möglichen Karten deines Gegners im Blick.",
 "在 WeirdChess，天气会让原本安全的格子变得危险。走棋时，还得算上棋子的技能，以及对手可能打出的卡牌。",
 "在 WeirdChess，原本安全的格子可能因天氣變得危險。下棋時，還得把棋子的技能和對手可能打出的卡牌一起算進去。"),
("Xem ba mốc của cùng một ván: Đá Lửa được báo trước ở <strong>a6</strong> và <strong>a2</strong>. Khi đá rơi, bên nào còn quân trên ô đó?",
 "Follow three moments from the same game. Fire Rock is due to hit <strong>a6</strong> and <strong>a2</strong>. Whose piece is still there when it lands?",
 "Schau dir drei Momente derselben Partie an. Feuerbrocken sind für <strong>a6</strong> und <strong>a2</strong> angekündigt. Wessen Figur steht beim Einschlag noch dort?",
 "看看同一盘棋的三个时刻：火山飞石预警标出了 <strong>a6</strong> 和 <strong>a2</strong>。飞石落下时，哪一方的棋子还留在这两格？",
 "看看同一場對局的三個時刻：火岩預警標出了 <strong>a6</strong> 和 <strong>a2</strong>。火岩落下時，哪一方的棋子還留在這兩格？"),
("Xem lại ba mốc của đợt Đá Lửa", "Replay three moments from the Fire Rock strike", "Drei Momente des Feuerbrocken-Einschlags ansehen", "回看火山飞石的三个时刻", "回看火岩落下前後的三個時刻"),
("Ván Weird chơi chung máy", "Local Weird game", "Lokale Weird-Partie", "本地 Weird 对局", "本機 Weird 對局"),
(" Dung Nham</span>", " Lava</span>", " Lava</span>", " 熔岩</span>", " 熔岩</span>"),
(">Còn 9 nước</label>", ">9 moves left</label>", ">Noch 9 Züge</label>", ">还剩 9 步</label>", ">再走 9 步</label>"),
("Còn 1 nước", "1 move left", "Noch 1 Zug", "还剩 1 步", "再走 1 步"),
("Đá Lửa rơi</label>", "Impact</label>", "Einschlag</label>", "飞石落下</label>", "火岩落下</label>"),
("Góc nhìn trên xuống. Hai ô a6 và a2 ở mép trái mang dấu cảnh báo; Tốt trắng vẫn ở a2.",
 "Overhead view. The left-edge squares a6 and a2 carry warning markers; the white pawn is still on a2.",
 "Draufsicht. Am linken Rand sind a6 und a2 mit Warnsymbolen markiert. Der weiße Bauer steht noch auf a2.",
 "俯视棋盘：左侧的 a6 和 a2 带有预警标记，白兵仍在 a2。",
 "從上方俯瞰棋盤：左側的 a6 和 a2 帶有預警標記，白兵仍在 a2。"),
("Game đánh dấu a6 và a2.</b> Còn 9 nước trước khi Đá Lửa rơi. Tốt trắng vẫn đứng ở a2.",
 "The game marks a6 and a2.</b> Fire Rock will hit those squares in 9 moves. The white pawn is still on a2.",
 "Das Spiel markiert a6 und a2.</b> In 9 Zügen schlagen dort die Feuerbrocken ein. Der weiße Bauer steht noch auf a2.",
 "棋盘标出了 a6 和 a2。</b> 再走 9 步，火山飞石就会落在这两格。白兵仍在 a2。",
 "棋盤標出了 a6 和 a2。</b> 再走 9 步，火岩就會落在這兩格。白兵仍在 a2。"),
("Tốt trắng đã chuyển sang a3. Tốt đen vừa đi vào a6, một ô vẫn có dấu cảnh báo.",
 "The white pawn is now on a3. The black pawn has just moved to a6, which is still marked.",
 "Der weiße Bauer ist jetzt auf a3. Der schwarze Bauer ist gerade nach a6 gezogen, das noch immer markiert ist.",
 "白兵已经走到 a3；黑兵刚走进仍带预警标记的 a6。",
 "白兵已走到 a3；黑兵剛走進仍有預警標記的 a6。"),
("a2 đã trống, a6 thì không.</b> Tốt trắng đã rời a2. Tốt đen vừa tiến vào a6 khi chỉ còn 1 nước.",
 "a2 is clear; a6 isn't.</b> White has moved off a2. Black has just moved a pawn onto a6 with 1 move to go.",
 "a2 ist frei, a6 nicht.</b> Weiß hat a2 geräumt. Schwarz hat bei nur noch einem Zug einen Bauern nach a6 gezogen.",
 "a2 已空，a6 却还有棋子。</b> 白兵撤出了 a2；只剩 1 步时，黑兵刚走到 a6。",
 "a2 已經清空，a6 卻還有棋子。</b> 白兵離開了 a2；只剩 1 步時，黑兵剛走到 a6。"),
("Tốt đen ở a6 có biểu tượng trạng thái sau Đá Lửa; không có quân nào ở a2.",
 "The black pawn on a6 shows status icons after the strike; a2 is empty.",
 "Nach dem Einschlag sind am schwarzen Bauern auf a6 Statussymbole zu sehen. a2 ist frei.",
 "飞石落下后，a6 的黑兵身上出现了状态图标；a2 无棋子。",
 "火岩落下後，a6 的黑兵出現狀態圖示；a2 沒有棋子。"),
("Đá rơi trúng Tốt đen ở a6.</b> Quân trúng Đá Lửa bị choáng và nhận cháy bỏng; a2 không có quân.",
 "Fire Rock hits the black pawn on a6.</b> The impact stuns and burns the pawn. There's no piece to hit on a2.",
 "Ein Feuerbrocken trifft den schwarzen Bauern auf a6.</b> Der Treffer betäubt den Bauern und verursacht Brand. Auf a2 steht keine Figur.",
 "火山飞石砸中 a6 的黑兵。</b> 黑兵陷入眩晕和灼烧；a2 无棋子可被击中。",
 "火岩擊中 a6 的黑兵。</b> 黑兵陷入暈眩並受到灼燒；a2 沒有棋子可被擊中。"),
("Cổ điển và Weird", "Classic and Weird", "Klassisch und Weird", "经典与 Weird", "經典與 Weird"),
("Cờ cổ điển</h3>", "Classic chess</h3>", "Klassisches Schach</h3>", "经典国际象棋</h3>", "經典西洋棋</h3>"),
("Luật cờ vua quen thuộc, không có kỹ năng, thẻ bài hay thời tiết.",
 "Familiar chess rules, without abilities, cards, or weather.",
 "Die vertrauten Schachregeln, ohne Fähigkeiten, Karten oder Wetter.",
 "沿用熟悉的国际象棋规则，没有棋子技能、卡牌或天气。",
 "沿用熟悉的西洋棋規則，沒有棋子技能、卡牌或天氣。"),
("Chế độ Weird</h3>", "Weird mode</h3>", "Weird-Modus</h3>", "Weird 模式</h3>", "Weird 模式</h3>"),
("Vẫn tính nước đi trên bàn cờ, nhưng kỹ năng, thẻ bài và hiệu ứng ô có thể đổi kế hoạch.",
 "You still calculate your moves, but abilities, cards, and effects on individual squares can change your plans.",
 "Du berechnest deine Züge wie gewohnt, doch Fähigkeiten, Karten und Feldeffekte können deinen Plan durchkreuzen.",
 "仍然要计算棋路，但技能、卡牌和格子效果随时可能打乱你的计划。",
 "你仍然得算棋，但技能、卡牌和格子效果可能打亂原本的計畫。"),
("Trước và trong một ván Weird", "Before and during a Weird game", "Vor und während einer Weird-Partie", "Weird 对局：准备与实战", "Weird 對局：準備與實戰"),
("Trước ván: chọn kỹ năng và bộ bài", "Before the game: choose abilities and a deck", "Vor der Partie: Fähigkeiten und Deck wählen", "开局前：选择技能和牌组", "開局前：選擇技能和牌組"),
("Bạn gắn kỹ năng cho quân và chuẩn bị bộ 20 lá trong Set up WeirdChess. Lá Choáng trong ảnh là một ví dụ.",
 "Assign abilities to your pieces and build a 20-card deck in WeirdChess setup. Stun is one of the cards you can pick.",
 "Weise deinen Figuren im WeirdChess-Setup Fähigkeiten zu und stelle ein Deck aus 20 Karten zusammen. „Betäuben“ ist eine der verfügbaren Karten.",
 "在 WeirdChess 设置中为棋子分配技能，并组好一套 20 张牌的牌组。眩晕就是可选卡牌之一。",
 "在 WeirdChess 設定中替棋子配置技能，並準備一副 20 張卡的牌組。暈眩就是其中一張可選卡牌。"),
("Trong ván: đọc ô được cảnh báo", "During the game: watch the marked squares", "Während der Partie: Warnfelder im Blick behalten", "对局中：留意预警格", "對局中：留意預警格"),
("Tình huống Đá Lửa phía trên là một ví dụ. Dấu cảnh báo cho bạn biết ô nào sắp chịu hiệu ứng để cân nhắc nước đi.",
 "The Fire Rock sequence above is one example. Warning markers tell you which squares will be affected before you make your move.",
 "Der Feuerbrocken-Einschlag oben ist ein Beispiel. Die Warnmarkierungen zeigen dir, welche Felder betroffen sein werden, bevor du deinen Zug machst.",
 "上面的火山飞石就是一个例子。落子前先看预警标记，就知道哪些格子即将受到影响。",
 "上方的火岩就是一個例子。落子前留意預警標記，你就知道哪些格子即將受到影響。"),
("Ảnh mục Bộ thẻ bài: toàn bộ màn hình trên desktop, cận cảnh lá Choáng trên điện thoại.",
 "Screenshot of the Vietnamese deck builder: full view on desktop, close-up of the Stun card on mobile.",
 "Screenshot des vietnamesischen Deck-Editors: Gesamtansicht am Desktop, Nahansicht der Karte „Betäuben“ auf dem Handy.",
 "越南语牌组编辑界面截图：桌面端为全屏，手机端为眩晕牌特写。",
 "越南文牌組編輯畫面的截圖：電腦版顯示完整介面，手機版顯示暈眩卡牌特寫。"),
("Bộ thẻ bài trong Set up WeirdChess.", "Deck builder in WeirdChess setup (Vietnamese game capture).", "Deck-Editor im WeirdChess-Setup (Spielaufnahme auf Vietnamesisch).", "WeirdChess 牌组编辑界面（越南语实机截图）。", "WeirdChess 牌組編輯介面（越南文實機截圖）。"),
("Bàn cờ thay áo", "A fresh look for the board", "Ein neuer Look fürs Brett", "换个棋盘主题", "替棋盤換個造型"),
("Một vài giao diện trong dự án, từ hoa anh đào đến bàn cờ thú cưng.",
 "A few of the game's board themes, from cherry blossoms to pets.",
 "Ein paar Brettdesigns aus dem Spiel, von Kirschblüten bis zu Haustieren.",
 "看看游戏里的几款棋盘主题，从樱花到宠物，各有风格。",
 "看看遊戲裡的幾款棋盤造型，從櫻花到寵物，各有風格。"),
("Bàn cờ màu hồng với họa tiết hoa anh đào", "Pink chessboard with cherry blossom decorations", "Rosa Schachbrett mit Kirschblütenmotiven", "带樱花装饰的粉色棋盘", "有櫻花裝飾的粉紅色棋盤"),
("Bàn cờ đỏ trầm Royal Crimson", "Dark red Royal Crimson chessboard", "Dunkelrotes Royal-Crimson-Schachbrett", "深红色的 Royal Crimson 棋盘", "深紅色的 Royal Crimson 棋盤"),
("Bàn cờ theo chủ đề thú cưng", "Pet-themed chessboard", "Schachbrett mit Haustiermotiven", "宠物主题棋盘", "寵物主題棋盤"),
("Hỗ trợ: ", "Support: ", "Support: ", "支持：", "客服："),
]
UK_SPELLINGS = {
    "without abilities, cards, or weather": "without abilities, cards or weather",
    "abilities, cards, and changing weather.": "abilities, cards and changing weather.",
    "abilities, cards, and effects on individual squares": "abilities, cards and effects on individual squares",
}
LOCALES = {
    "vi": ("VI", "Ngôn ngữ: Tiếng Việt", "Tiếng Việt", None),
    "en-US": ("EN-US", "Language: English (US)", "English (US)", 1),
    "en-GB": ("EN-GB", "Language: English (UK)", "English (UK)", 1),
    "de": ("DE", "Sprache: Deutsch", "Deutsch", 2),
    "zh-CN": ("简中", "语言：简体中文", "简体中文", 3),
    "zh-TW": ("繁中", "語言：繁體中文", "繁體中文", 4),
}

def path(locale):
    return "/gioi-thieu/" if locale == "vi" else f"/gioi-thieu/{locale}/"

def selector(locale):
    abbreviation, label, _, _ = LOCALES[locale]
    links = []
    for key, (_, _, name, _) in LOCALES.items():
        current = ' aria-current="page"' if key == locale else ""
        links.append(f'<li><a href="{path(key)}" lang="{key}" hreflang="{key}"{current}>{name}</a></li>')
    return (
        '<!-- intro-language:start -->\n<details class="lang-select">\n'
        f'<summary aria-label="{label}">{abbreviation}</summary>\n<ul>\n'
        + "\n".join(links)
        + '\n</ul>\n</details>\n<!-- intro-language:end -->'
    )

def generate(source, locale):
    column = LOCALES[locale][3]
    if source.count('<html lang="vi">') != 1:
        raise ValueError("Expected Vietnamese source at index.html")
    page = source.replace('<html lang="vi">', f'<html lang="{locale}">', 1)
    if column:
        for row in TEXT:
            needle = row[0]
            if page.count(needle) != 1:
                raise ValueError(f"{locale}: expected one instance of {needle!r}")
            page = page.replace(needle, row[column], 1)
        page = page.replace("./assets/", "../assets/")
    if locale == "en-GB":
        for us, uk in UK_SPELLINGS.items():
            page = page.replace(us, uk)
    page, count = re.subn(
        r"<!-- intro-language:start -->.*?<!-- intro-language:end -->",
        lambda _: selector(locale),
        page,
        flags=re.S,
    )
    if count != 1:
        raise ValueError("Language selector markers were missing")
    return page

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Fail if any generated page is out of date.")
    args = parser.parse_args()
    source = (ROOT / "index.html").read_text(encoding="utf-8")
    for locale in LOCALES:
        dest = ROOT / "index.html" if locale == "vi" else ROOT / locale / "index.html"
        page = generate(source, locale)
        if args.check:
            if not dest.exists() or dest.read_text(encoding="utf-8") != page:
                raise SystemExit(f"Out of date: {dest.relative_to(ROOT)}")
        else:
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_text(page, encoding="utf-8")
