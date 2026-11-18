# web-dashboard-remaining-guards-audit-20261031 実行Summary

- Task: web-dashboard-remaining-guards-audit-20261031
- Worker: slot-2
- Attempt: 1f07ebde-8c5b-409a-af30-6f94b61b1209
- Outcome: partial
- Execution Repository: web
- Updated At: 2026-10-30T15:11:17.867Z

## 実行結果

変更されたDashboardソースの複合条件を調査し、独立したレコード、識別子、権限、寿命、状態の判断が残る箇所を特定した。提案は既存の短絡順序と表示・拒否結果を維持する整理であり、現時点で動作不具合と断定するものではない。変更テスト全体と関連要件の全面的なレビューは未完了。

## 変更Path

- なし

## 検証

- git diff -- src/app/project-dashboard: 変更された5つのソースファイルを特定し、差分と複合条件を静的に調査した。テストは実行していない。

## Findings

- 報告（未検証）: 【観察・提案】src/app/project-dashboard/task-assignee-api.ts:105-115 は本人IDと担当者、3つの独立した権限フラグ、disabledReasonの型とcanEditとの整合性をそれぞれ同じ条件にまとめている。各述語を左から順に個別の早期returnに分け、値の型を確定してから整合性を確認すると評価順を維持できる。候補者の配列・各要素・重複確認（108-110行）は同じコレクションの段階的検証であり、分類は別にする。
- 報告（未検証）: 【観察・提案】src/app/project-dashboard/task-assignee-api.ts:120 はProject IDとTask IDの一致を混在させている。Project、Taskの順に同じエラーで拒否すれば短絡順を維持できる。同ファイル154行はレコード判定とエラー種別の判定が混在しており、レコードでない場合を先に返してからerrorを読む。118行のreceipt読み取りはレコード確認後だが、他フィールドの拒否より先に行われるため、整理時に移動すると評価順が変わる。
- 報告（未検証）: 【観察・提案】src/app/project-dashboard/task-assignee.tsx:23 はロード状態、要求キー、APIインスタンスの識別を一つの条件にまとめている。loading、key不一致、api不一致の順に判定し、それぞれloadingを返せば元の順序を保てる。53行はbusy、ready状態、編集権限を混在させており、その順で早期returnに分けられる。39-44行はready状態、本人選択、受領状態、受領可否を組み合わせているため、readyを先に確定し、本人・receipt・canReceiveSelfの順で分岐する。94行は送信中と選択状態による無効化を統合している。
- 報告（未検証）: 【観察・提案】src/app/project-dashboard/project-dashboard.tsx:280,287 は前回結果の種別、キーの一致、値またはエラーの同一性を混在させる。種別、キー、Object.isの順でネストまたは早期判定にすると、現在の更新抑制と評価順を保てる。830行は通信エラーとrepositoriesのunavailable状態を同一のフィードバックにまとめるが、両者は独立した原因である。通信エラーを先に確認し、なければrepository状態を確認する。テストは失敗と最後の正常データの併存を要求しているため、contentをfeedbackに従属させない。
- 報告（未検証）: 【観察・提案】src/app/project-dashboard/project-dashboard.tsx:1280 と1425 はHuman GateのIDと版の欠落を一つの条件にしている。ID、版の順に確認し、現在のREAD_ONLYと同じ警告を維持できる。変更外にも同ファイル1505、1510、1522-1525行には権限、送信・再取得状態、最新レコードの存在と状態の混在がある。分離する場合は現在の左から右への順序と1527-1529行の権限エラーメッセージ優先を維持する。
- 報告（未検証）: 【観察・提案】src/app/project-dashboard/project-dashboard-logic.ts:681 と691 はそれぞれexpected/latestの存在、表示対象・OPEN状態・承認要否をまとめている。各判断を現順で分け、同じ拒否理由を返すことができる。651行および661-664行のstale判定にも別のレコードやGate ID・版・状態・承認者の比較がある。既存の理由優先順位を変えずに分離する必要がある。
- 報告（未検証）: 【区別】src/app/project-dashboard/task-assignee-api.ts:121 のversion型・安全整数・範囲、project-dashboard-logic.ts:715-727 の各RETURN入力の未定義・空判定は同一フィールドの段階的検証。project-dashboard.tsx:1398 のEDITINGとREADYは同じoperation.kindの許容代替、project-dashboard-api.ts:1258 の401と403は同じstatusの代替であり、独立した判断として扱わない。project-dashboard.tsx:1932 はArtifactと安全なPRのどちらかが存在すれば同じ節を表示する選択肢で、独立した入力ではあるが、そのOR自体は表示要件上の一体の代替である。
- 報告（未検証）: 【関連テスト】tests/project-dashboard/logic.test.ts:494 はMap承認の拒否理由の優先順とRETURN入力の短絡を検証する。tests/project-dashboard/render.integration.test.tsx:1753,1800,1861,1889,1935 はキー切替、最後の正常データ、エラー併存、無効化・破棄後の応答、identity表示の優先順を扱う。tests/project-dashboard/task-assignee.render.test.tsx:36,63,81,88 は保存、変更なし、権限なし、古い応答を扱い、tests/project-dashboard/task-assignee-api.test.ts:18 は別Task、重複候補、不正versionを扱う。独立条件の同時不成立時の評価順や自己受領の全組合せをこれらが網羅するとは確認できない。
- 報告（未検証）: 【要件根拠】requirements/06-task-assignment.md:31-39 は本人への割当と受領、受領条件、担当変更時の版・権限確認を区別している。UI側の条件整理はこれらの意味とControl Serverによる最終判断を維持する必要がある。

## Follow-up

- 変更されたtests/project-dashboard/browser-api-stub.ts、api.test.ts、task-assignee-api.test.ts、task-assignee.render.test.tsx、logic.test.ts、render.integration.test.tsxは関連箇所を確認したが、全差分を逐行レビューしていない。残りの未変更テスト、CSS、要件文書全体も未レビュー。
- 正式Ticketと対象ADRは契約のread_scopeに含まれていないため未確認。条件分離が今回の受入基準を超えて仕様変更を伴う場合は、それらの確認が必要。
