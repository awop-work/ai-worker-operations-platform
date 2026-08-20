# 02 Project、認証、権限

- 対応要件：[02 Project、認証、権限](../../requirements/02-project-access.md)
- 実装計画：[IP-02 Project、認証、権限](../../implementation-plan.md#ip-02-project認証権限)
- 標準工数：60人日

## チケット

| ID | 題名 | 人日 | 依存 | ファイル |
| --- | --- | ---: | --- | --- |
| AWOP-02-01 | GitHub OAuthとApplication Session | 10 | AWOP-01-02、AWOP-01-03、AWOP-01-06 | [AWOP-02-01](./tickets/AWOP-02-01.md) |
| AWOP-02-02 | ProjectとMembership | 8 | AWOP-01-03、AWOP-01-04 | [AWOP-02-02](./tickets/AWOP-02-02.md) |
| AWOP-02-03 | Roleと操作権限 | 7 | AWOP-02-02 | [AWOP-02-03](./tickets/AWOP-02-03.md) |
| AWOP-02-04 | Work AreaとCapability | 8 | AWOP-02-02、AWOP-02-03 | [AWOP-02-04](./tickets/AWOP-02-04.md) |
| AWOP-02-05 | Invite lifecycle | 10 | AWOP-02-01、AWOP-02-02、AWOP-02-03 | [AWOP-02-05](./tickets/AWOP-02-05.md) |
| AWOP-02-06 | メール確認Code | 6 | AWOP-02-05 | [AWOP-02-06](./tickets/AWOP-02-06.md) |
| AWOP-02-07 | Project Scope認可 | 7 | AWOP-02-01、AWOP-02-02、AWOP-02-03、AWOP-01-04 | [AWOP-02-07](./tickets/AWOP-02-07.md) |
| AWOP-02-08 | Project退出とRole、Capability途中変更連携 | 4 | AWOP-02-04、AWOP-02-07、IP-13 Action Matrix | [AWOP-02-08](./tickets/AWOP-02-08.md) |
| **合計** |  | **60** |  |  |

6人日以上のAWOP-02-01〜AWOP-02-07は親チケットである。担当者は着手前に、対象と受け入れ条件を変えず、1〜5人日の子チケットへ分割する。

## 推奨順

1. AWOP-02-01とAWOP-02-02を並行して進める。
2. ProjectとMembershipの確定後にAWOP-02-03、続いてAWOP-02-04を進める。
3. AWOP-02-05とAWOP-02-06を順に実装し、AWOP-02-07で全操作へProject Scopeを適用する。
4. IP-13のAction Matrix確定後にAWOP-02-08を結合する。

## 領域外

- 招待メール送信Adapterと画面Componentは領域09で扱う。
- Runner processとOperation Journalは領域05、Task状態変更は領域04で扱う。
- Mapは領域08、Human GateとCancelは領域07、横断E2Eは領域12で扱う。
