/** Authored puzzle fixtures; answers are public for practice.
 * Keep these exact action arrays in sync with the private SQL event_engine.challenges seed.
 * A matching solution validates a known answer, not human/unaided play. */
import type { Locale } from '../i18n/locale';
import { translateCopy } from '../i18n/extended/copy';

export type EventPiece = 'r' | 'b' | 'n';
type Copy = readonly [title: string, description: string, lesson: string, feedback: string];
export type ChallengeFixture = {
  id: string;
  tier: number;
  fen: string;
  mode: 'standard' | 'weather' | 'shift' | 'shorten' | 'revive';
  solution: readonly string[];
  tiles?: Readonly<Record<string, number>>;
  reserve?: readonly EventPiece[];
  wards?: readonly string[];
  copy: Readonly<Record<'vi' | 'en', Copy>>;
};

export const EVENT_CHALLENGE_FIXTURES: Readonly<Record<string, readonly ChallengeFixture[]>> = {
  "sun-moon-launch": [
    {
      "id": "sun1",
      "tier": 1,
      "fen": "6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1",
      "mode": "standard",
      "solution": [
        "move:e1:e8"
      ],
      "copy": {
        "vi": [
          "Nắng xuyên thành",
          "Trắng đi. Chiếu hết trong một nước ở hàng cuối.",
          "Ba tốt chắn đường lui của vua. Tìm cột trống cho xe.",
          "Xe lên e8 chiếu hết. Ba tốt đen đã chặn lối thoát của vua."
        ],
        "en": [
          "Last-rank strike",
          "White to move. Deliver mate in one.",
          "The pawns leave the king no room. Look along the open file.",
          "The rook seals the back rank."
        ]
      }
    },
    {
      "id": "moon1",
      "tier": 1,
      "fen": "4R1k1/5ppp/8/2b5/8/8/5PPP/6K1 b - - 0 1",
      "mode": "standard",
      "solution": [
        "move:c5:f8"
      ],
      "copy": {
        "vi": [
          "Bóng trăng chắn lối",
          "Đen đi. Xe trắng vừa chiếu. Hãy tìm nước duy nhất cứu vua.",
          "Vua không có đường lui. Dùng tượng chặn đường xe.",
          "Tượng tới f8, đứng giữa xe và vua. Đen đã thoát chiếu."
        ],
        "en": [
          "A last line of defence",
          "Black to move. Stop the rook’s check.",
          "The king cannot move; try placing a bishop between the king and the rook.",
          "The bishop blocks the check."
        ]
      }
    },
    {
      "id": "sun2",
      "tier": 2,
      "fen": "5rk1/5ppp/8/6NQ/8/8/5PPP/6K1 w - - 0 1",
      "mode": "standard",
      "solution": [
        "move:h5:h7"
      ],
      "copy": {
        "vi": [
          "Rực lửa cánh vua",
          "Trắng đi. Phối hợp hậu và mã để chiếu hết trong một nước.",
          "Nhìn hai tốt mà mã g5 đang nhắm tới. Xe đen đã bịt ô f8.",
          "Hậu bắt tốt h7 chiếu hết. Mã g5 bảo vệ hậu."
        ],
        "en": [
          "Pressure on the king",
          "White to move. Find mate in one with queen and knight.",
          "Look for the two enemy pawns your knight can reach.",
          "The knight protects the queen on h7."
        ]
      }
    },
    {
      "id": "moon2",
      "tier": 2,
      "fen": "4r1k1/5ppQ/8/6N1/8/8/5PPP/6K1 b - - 0 1",
      "mode": "standard",
      "solution": [
        "move:g8:f8"
      ],
      "copy": {
        "vi": [
          "Khe sáng cuối cùng",
          "Đen đi. Hậu trắng đang chiếu. Tìm ô an toàn cho vua.",
          "Xe đen đứng xa hơn một ô. Hãy đưa vua về phía xe.",
          "Vua lùi về f8. Mã g5 không kiểm soát ô này."
        ],
        "en": [
          "A square of refuge",
          "Black to move. Escape the queen’s check.",
          "The rook has left an empty square beside the king.",
          "The king escapes to f8."
        ]
      }
    },
    {
      "id": "sun3",
      "tier": 3,
      "fen": "6rk/6pp/7N/8/8/8/5PPP/6K1 w - - 0 1",
      "mode": "standard",
      "solution": [
        "move:h6:f7"
      ],
      "copy": {
        "vi": [
          "Vầng dương khép lại",
          "Trắng đi. Tận dụng góc bàn chật hẹp để chiếu hết trong một nước.",
          "Đừng bắt xe. Chính chiếc xe đang nhốt vua đen.",
          "Mã tới f7 chiếu hết. Vua bị vây kín bởi chính quân mình."
        ],
        "en": [
          "The sealed corner",
          "White to move. Deliver mate in one.",
          "Do not take the rook: it keeps its own king trapped.",
          "The knight gives mate from f7."
        ]
      }
    },
    {
      "id": "moon3",
      "tier": 3,
      "fen": "5rrk/5Npp/8/8/8/8/5PPP/6K1 b - - 0 1",
      "mode": "standard",
      "solution": [
        "move:f8:f7"
      ],
      "copy": {
        "vi": [
          "Phá vòng nhật thực",
          "Đen đi. Mã trắng vừa chiếu. Hãy cứu vua trong góc.",
          "Không thể chặn đường mã đang chiếu. Quân nào bắt được mã?",
          "Xe f8 bắt mã ở f7. Vua không cần rời góc bàn."
        ],
        "en": [
          "Break the eclipse",
          "Black to move. Escape the knight’s check.",
          "You cannot block a knight’s check. Can you take the knight?",
          "The rook takes the knight and saves the king."
        ]
      }
    }
  ],
  "puzzle-course-sprint": [
    {
      "id": "puzzle-sun1",
      "tier": 1,
      "fen": "6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1",
      "mode": "standard",
      "solution": [
        "move:e1:e8"
      ],
      "copy": {
        "vi": [
          "Chốt đường lui",
          "Trắng đi. Chiếu hết trong một nước ở hàng cuối.",
          "Khi quân tốt cùng phe chặn đường tiến của vua, xe hoặc hậu có thể khóa cả hàng cuối. Hãy thử đếm các ô thoát của vua trước khi tìm nước chiếu.",
          "Xe lên e8 chiếu hết. Ba tốt đen đã chặn lối thoát của vua."
        ],
        "en": [
          "Seal the back rank",
          "White to move. Deliver mate in one on the back rank.",
          "Count the king’s escape squares before checking with the rook.",
          "The king is boxed in by its own pawns."
        ]
      }
    },
    {
      "id": "puzzle-moon1",
      "tier": 1,
      "fen": "4R1k1/5ppp/8/2b5/8/8/5PPP/6K1 b - - 0 1",
      "mode": "standard",
      "solution": [
        "move:c5:f8"
      ],
      "copy": {
        "vi": [
          "Chặn đường xe",
          "Đen đi. Tìm một nước để thoát đường chiếu hàng cuối của xe trắng.",
          "Khi bị xe, tượng hoặc hậu chiếu, hãy kiểm tra ba cách: chạy vua, bắt quân chiếu hoặc xen một quân vào đường chiếu. Nếu vua bị kẹt sau hàng tốt, cách thứ ba có thể cứu thế cờ.",
          "Tượng tới f8, đứng giữa xe và vua. Đen đã thoát chiếu."
        ],
        "en": [
          "Block the rook",
          "Black to move. Stop the back-rank check.",
          "For a sliding attack, try moving the king, capturing the attacker or interposing.",
          "The bishop interposes on f8."
        ]
      }
    },
    {
      "id": "puzzle-sun2",
      "tier": 2,
      "fen": "4k3/3n4/8/8/2B5/8/5PPP/6K1 w - - 0 1",
      "mode": "standard",
      "solution": [
        "move:c4:b5"
      ],
      "copy": {
        "vi": [
          "Ghim mã vào vua",
          "Trắng đi. Di chuyển tượng để ghim mã đen vào vua.",
          "Khi tượng, xe hoặc hậu ngắm vào vua qua một quân đối thủ, quân ở giữa không thể rời đường ngắm nếu việc đó khiến vua bị chiếu. Đó là ghim tuyệt đối.",
          "Tượng b5 ghim mã d7 vào vua e8. Mã không được rời đường chéo này."
        ],
        "en": [
          "Pin the knight",
          "White to move. Pin the black knight to its king.",
          "Find a diagonal that runs through both the knight and the king.",
          "The bishop pins the knight on the b5–e8 diagonal."
        ]
      }
    },
    {
      "id": "puzzle-moon2",
      "tier": 2,
      "fen": "4k3/3n4/6N1/1B6/8/8/5PPP/6K1 b - - 0 1",
      "mode": "standard",
      "solution": [
        "move:e8:d8"
      ],
      "copy": {
        "vi": [
          "Giải ghim, giữ mã",
          "Đen đi. Dời vua để giải ghim mà vẫn bảo vệ được mã d7.",
          "Đưa vua khỏi đường tấn công có thể giải ghim, nhưng quân vừa được giải ghim vẫn có thể bị bắt. Tìm ô cho vua làm được cả hai việc: rời đường ngắm và bảo vệ quân đang bị đe dọa.",
          "Vua đến d8, vừa rời đường chéo của tượng, vừa bảo vệ mã d7."
        ],
        "en": [
          "Unpin and protect",
          "Black to move. Free the knight and keep it protected.",
          "Move the king off the bishop’s diagonal, but stay next to the knight.",
          "The king on d8 defends the knight and breaks the pin."
        ]
      }
    },
    {
      "id": "puzzle-sun3",
      "tier": 3,
      "fen": "4k3/7q/8/3N4/8/8/8/6K1 w - - 0 1",
      "mode": "standard",
      "solution": [
        "move:d5:f6"
      ],
      "copy": {
        "vi": [
          "Chĩa vua và hậu",
          "Trắng đi. Dùng mã chiếu vua đen đồng thời tấn công hậu h7.",
          "Mã có thể đe dọa hai quân cùng lúc. Nếu một mục tiêu là vua, đối phương phải xử lý nước chiếu trước. Hãy tìm một ô mà từ đó mã tấn công được cả hai mục tiêu.",
          "Mã đến f6. Vua bị chiếu, hậu h7 đồng thời bị tấn công."
        ],
        "en": [
          "Fork the king and queen",
          "White to move. Check the king and attack the queen with one knight move.",
          "Find a square a knight’s move away from both targets.",
          "The knight attacks the king and queen at once."
        ]
      }
    },
    {
      "id": "puzzle-moon3",
      "tier": 3,
      "fen": "4kr2/7q/5N2/8/8/8/8/6K1 b - - 0 1",
      "mode": "standard",
      "solution": [
        "move:f8:f6"
      ],
      "copy": {
        "vi": [
          "Bẻ đòn chĩa",
          "Đen đi. Hóa giải nước chiếu của mã mà không bỏ hậu h7 cho mã bắt.",
          "Khác với đòn chiếu bằng xe hoặc tượng, đòn chiếu bằng mã không thể bị chặn. Thay vì chạy vua và để mất quân thứ hai, kiểm tra xem có thể bắt chính quân mã không.",
          "Xe bắt mã f6. Đen vừa thoát chiếu vừa giữ được hậu."
        ],
        "en": [
          "Break the fork",
          "Black to move. Escape check without giving up the queen.",
          "Instead of moving the king, look for a piece that can take the knight.",
          "The rook takes the knight, ending both threats."
        ]
      }
    }
  ],
  "weird-mastery": [
    {
      "id": "solo1",
      "tier": 1,
      "fen": "k7/8/8/8/8/1b3r2/3P4/4K3 w - - 0 1",
      "mode": "weather",
      "solution": [
        "move:e1:e2"
      ],
      "copy": {
        "vi": [
          "Chạy khỏi Thảm Lửa",
          "Vua e1 đã cháy 4/5. Tìm ô an toàn trước lần tiếp theo Trắng nhận lượt.",
          "Mỗi lần tới lượt bên mình, quân trên Thảm Lửa cộng một mức cháy; tới 5 thì quân bị thiêu. Hãy rời vùng nguy hiểm và tránh ô bị đối thủ kiểm soát.",
          "Vua đã tới ô an toàn. Ra khỏi Thảm Lửa giúp giảm cháy ở nhịp tiếp theo."
        ],
        "en": [
          "Escape the fire",
          "The king has 4 of 5 burn stacks. Move it to a safe square before the next fire tick.",
          "The bishop and rook cover most escapes. Find a square outside their attacks and the Fire Carpet.",
          "The king steps off the Fire Carpet."
        ]
      },
      "tiles": {
        "e1": 6
      }
    },
    {
      "id": "solo2",
      "tier": 2,
      "fen": "7k/7p/8/8/8/5b2/3PPP2/3RKB2 w - - 0 1",
      "mode": "shift",
      "solution": [
        "shift:e1:f3"
      ],
      "copy": {
        "vi": [
          "Dời lửa sang đối thủ",
          "Vua hết ô để chạy. Dùng Dời Ô để cứu vua và đặt Thảm Lửa dưới Tượng đen.",
          "Dời một ô thời tiết đang hoạt động (không phải Sụp Đổ hay Đá Lửa) tối đa hai ô theo khoảng cách Vua. Ô đích không được có Vua hoặc cùng loại thời tiết. Lá này kết thúc lượt.",
          "Dời Ô đưa Thảm Lửa lên f3. Vua đứng yên nhưng không còn trên vùng cháy."
        ],
        "en": [
          "Shift the fire",
          "The king cannot move. Shift the Fire Carpet under the enemy bishop.",
          "Shift Tile costs a move. It can shift an active Fire Carpet up to two squares, but not onto a king or another Fire Carpet.",
          "The Fire Carpet now sits under the enemy bishop."
        ]
      },
      "tiles": {
        "e1": 6
      }
    },
    {
      "id": "solo3",
      "tier": 3,
      "fen": "7k/8/8/8/r7/1b3r2/3P4/4K3 w - - 0 1",
      "mode": "shorten",
      "solution": [
        "shorten:e2",
        "move:e1:e2"
      ],
      "copy": {
        "vi": [
          "Dọn lối trong một lượt",
          "Ô thoát duy nhất e2 cũng đang cháy. Dùng Rút Ngắn dập lửa trên e2, rồi đưa Vua ra khỏi e1 trong cùng lượt.",
          "Chọn một ô thời tiết đang hoạt động, trừ 4 nước của cả vùng chứa ô đó. Còn 4 nước trở xuống thì vùng biến mất ngay. Sau khi đánh lá vẫn có thể đi Vua.",
          "Rút Ngắn dập lửa e2 mà không đổi lượt; Vua tới ô đã an toàn."
        ],
        "en": [
          "Clear an escape route",
          "The only legal king move leads to more fire. Shorten the Fire Carpet on the escape square, then move the king.",
          "Shorten reduces a tile’s duration by four without using your move. Target the shorter Fire Carpet first.",
          "You cleared e2 without ending the turn and moved the king to safety."
        ]
      },
      "tiles": {
        "e1": 6,
        "e2": 3
      }
    }
  ],
  "horrorfic-night": [
    {
      "id": "horror1",
      "tier": 1,
      "fen": "k3r3/8/8/8/8/8/3P1P2/4K3 w - - 0 1",
      "mode": "revive",
      "solution": [
        "revive:r:e2"
      ],
      "reserve": [
        "r",
        "n"
      ],
      "wards": [
        "d1",
        "e2",
        "f1"
      ],
      "copy": {
        "vi": [
          "Trấn cửa mộ",
          "Hồi sinh một quân cạnh Vua để vừa chặn chiếu, vừa tấn công Xe đen.",
          "Quân chắn chiếu phải còn tấn công được Xe dọc cột e.",
          "Xe hồi sinh đã chắn chiếu và tấn công e8."
        ],
        "en": [
          "Seal the vault",
          "Revive a piece beside the king to block the check and attack the enemy rook.",
          "Only a piece that attacks straight up the e-file can threaten the rook after blocking its check.",
          "Your revived rook blocks the check and attacks e8."
        ]
      }
    },
    {
      "id": "horror2",
      "tier": 2,
      "fen": "7k/2q5/3r4/8/8/8/6P1/4K3 w - - 0 1",
      "mode": "revive",
      "solution": [
        "revive:n:b5"
      ],
      "reserve": [
        "n",
        "r"
      ],
      "wards": [
        "b5",
        "c5",
        "c4"
      ],
      "copy": {
        "vi": [
          "Một đòn, hai bóng",
          "Hồi sinh một quân trên ô nghi thức để tấn công cả Xe và Hậu đen.",
          "Tìm ô cách cả c7 lẫn d6 đúng một bước Mã.",
          "Mã hồi sinh tấn công được cả Xe và Hậu đen."
        ],
        "en": [
          "A double haunting",
          "Revive a piece on a marked square to attack the black rook and queen at the same time.",
          "Look for a square a knight’s move away from both c7 and d6.",
          "Your revived knight attacks both enemy pieces."
        ]
      }
    },
    {
      "id": "horror3",
      "tier": 3,
      "fen": "7k/8/8/8/1b6/8/5P2/4K3 w - - 0 1",
      "mode": "revive",
      "solution": [
        "revive:b:d2"
      ],
      "reserve": [
        "r",
        "b"
      ],
      "wards": [
        "d2",
        "e2",
        "f1"
      ],
      "copy": {
        "vi": [
          "Đường chéo ma trơi",
          "Hồi sinh một quân cạnh Vua để vừa chặn chiếu, vừa tấn công Tượng đen.",
          "Chọn quân đi đường chéo rồi đặt giữa quân chiếu và Vua.",
          "Tượng hồi sinh đã chắn chiếu và tấn công b4."
        ],
        "en": [
          "The haunted diagonal",
          "Revive a piece beside the king to block the check and attack the enemy bishop.",
          "Choose a piece that moves on a diagonal, and place it between the attacker and the king.",
          "Your revived bishop blocks the check and attacks b4."
        ]
      }
    }
  ]
};

export function getChallenges(eventId: string, locale: Locale = 'vi') {
  return (EVENT_CHALLENGE_FIXTURES[eventId] ?? []).map((challenge) => {
    const [title, description, lesson, feedback] = challenge.copy.vi.map((value, i) => {
      const localized = translateCopy(locale, value);
      return locale === 'vi' || localized !== value ? localized : challenge.copy.en[i];
    });
    return { ...challenge, title, description, lesson, feedback };
  });
}
export type EventChallengeData = ReturnType<typeof getChallenges>[number];
