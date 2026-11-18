# web-settings-guards-test-evidence-audit-20261030 実行Summary

- Task: web-settings-guards-test-evidence-audit-20261030
- Worker: slot-1
- Attempt: 06331c68-147a-4c14-8a0a-8ae33b897246
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-10-30T14:58:04.518Z

## 実行結果

指定 SHA-256 の Project Settings 実装を読み取り専用で調査し、参加者・招待、publication、再取得、自動設定のガードとテストを対応付けた。条件の組み合わせと副作用の優先順位には追加テストの余地がある。

## 変更Path

- なし

## 検証

- shasum -a 256 src/app/project-settings/project-settings.tsx: 73e4e05fe41558c4066856e9aca5b2fbdaf4ff54a9e10684e094a45d7f4d4e94 と一致。
- テスト実行: 実行していない。依頼は読み取り専用の証拠調査であり、テスト内容を静的に確認した。

## Findings

- 報告（未検証）: 観察: 管理権限は Project Admin と対象の effective permission の両方を要求する。Role 変更は無効な Role、作成者、同一 Role、権限なしを先に無言で除外し、API 未接続ならエラーを設定する。その後 runAction が保存中を除外し、mutation、refresh、成功通知の順に実行する。mutation または refresh 失敗ではエラーを出し、最後に保存状態を解除する。表示側は非 ACTIVE 参加者も disabled にする。根拠: src/app/project-settings/project-settings.tsx:207、:661、:688、:902。
- 報告（未検証）: 観察: 招待送信は権限なし、API 未接続、保存中、空白メールのいずれかで停止するが、権限なしまたは API 未接続を含む場合だけ UPDATE_UNAVAILABLE を表示する。成功時は通知と入力消去を先に行い、次に refresh を試す。refresh の失敗は招待済みとして握りつぶす。ダイアログを開く際は権限と保存中、閉じる際は保存中を確認し、閉じた後にフォーカスを戻す。根拠: src/app/project-settings/project-settings.tsx:713。
- 報告（未検証）: 観察: 参加者削除の開始は権限・ACTIVE 状態、他の保存／削除中、lifetime owner、Project 一致の順に止め、適格性を調べてから snapshot API の有無を確認する。snapshot 応答は request の所有権と参加者・Project の一致を確認する。確定時は ready、所有権、Project、権限、現在の参加者情報での適格性、削除 API の順に確認し、保存済み snapshot で削除する。成功表示は refresh が同じ Project の利用可能な一覧を返し、対象が不在と確認できた後だけ行う。根拠: src/app/project-settings/project-settings.tsx:758、:799。要件上も最後の有効 Admin の保護、Server による認可、安全条件、実際の完了と失敗の区別が必要である: requirements/02-project-access.md:125、requirements/09-interface-and-artifacts.md:5。
- 報告（未検証）: 観察: publication は active・owner・generation を確認し、state updater 内でも再確認する。settings の反映には最新 sequence を要求する一方、settled は同じ pending request の保存状態を解除できる。初回読込は effect の active と lifetime generation を確認する。refresh は開始前に active／owner を確認し、応答後に active／owner／generation を再確認して publish する。sequence が古い場合、publish は表示を更新しないが refresh 自体は取得値を呼び出し元に返す。根拠: src/app/project-settings/project-settings.tsx:1111、:1134、:1139、:1189。
- 報告（未検証）: 観察: 自動設定 UI は管理権限、automation の available、version、保存中、各値の null を使って disabled にする。handler は現在値、active／owner、保存中、管理権限、version を順に確認し、sequence を増やして saving を発行した後 PATCH する。最新 request の成功は PATCH 結果を反映してから GET、version conflict は GET 後に元の conflict を表示する。GET 失敗はエラーとし、finally で保存状態を settle する。handler 自体は automation.status と個別値の null を再検査しない。根拠: src/app/project-settings/project-settings.tsx:391、:1202。
- 報告（未検証）: テスト対応: tests/project-settings/render.integration.test.ts:318、:346 は表示権限と Role／招待の mutation・待機・refresh、:437、:498、:549 は招待ダイアログの keyboard／focus と失敗後の再試行を扱う。:834、:905、:1214、:1340、:1443、:1474 は最後の Admin、snapshot、scope 離脱、競合、再確認と focus を扱う。tests/project-settings/api.test.ts:237、:435、:532、:578、:974 は権限拒否、automation と membership／招待の API 契約およびエラーを扱う。
- 報告（未検証）: テスト対応: tests/project-settings/render.integration.test.ts:1133、:1155、:1181、:1265、:1314、:1405 は A-B-A・unmount、refresh と save の順序、古い callback、PATCH 後 GET 失敗、version conflict、superseded save を扱う。
- 報告（未検証）: 提案・未検証の範囲: 複数の拒否条件が同時に成立する際の優先順位、特に招待の権限／API 不在と空欄／保存中の組み合わせ、Role 変更の無効値・作成者・同一 Role と API 不在の組み合わせを個別に検証するテストは確認できなかった。各ケースで API 呼び出し、エラー、通知が変化しないかを明示すると分岐の意図を固定できる。
- 報告（未検証）: 提案・未検証の範囲: 自動設定の handler について、disabled 表示と異なる stale callback から unavailable または値 null の状態が渡るケース、および権限・version・保存中・lifetime の組み合わせごとの副作用は網羅されていない。refresh の古い sequence が表示に反映されなくても呼び出し元へ値を返す場合と、その戻り値を削除の完了判定に使う交差ケースも明示的なテストを確認できなかった。これらはカバレッジ上の提案であり、実利用経路での不具合を断定するものではない。

## Follow-up

- なし
