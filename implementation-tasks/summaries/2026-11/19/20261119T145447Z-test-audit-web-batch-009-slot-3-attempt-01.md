# test-audit-web-batch-009 実行Summary

- Task: test-audit-web-batch-009
- Worker: slot-3
- Attempt: a528c13e-a97c-44c0-9b97-89fefbee169e
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-19T14:54:47.741Z

## 実行結果

静的調査の結果、対象3ファイルに18宣言・18登録テストを確認。主分類はAが18件、B〜F・Uが各0件。実行状態とテストの価値は別軸であり、CI設定上の実行対象であることと、実際に実行・成功したことは区別する。テストは実行していない。基準コミット5583733c9cd364f7ea29028c2b09e6de6e3f7992の現在HEADとの一致は独立に検証していない。

## 変更Path

- なし

## 検証

- 静的閲覧: 対象3ファイル、package.json、tsconfig.test.json、tsconfig.test-render.json、.github/workflows/ci.yml、関連テストと要件: 完了。テスト・ビルド・外部接続は契約により未実行。

## Findings

- 報告（未検証）: 数え方: tests/invite-acceptance/render.integration.test.tsは16宣言・16登録、tests/last-project.test.tsは1宣言・1登録、tests/manual-integration-confirmation/api.test.tsは1宣言・1登録。生成登録はない。render.integration.test.ts:553は1テスト内部でEXPIRED、INVALID_INVITE/404、ACCEPTEDの3入力を順に検査し、3個の登録テストではない。先行入力の失敗時は後続入力まで到達しない。
- 報告（未検証）: CI入口: package.json:16-17のnpm testはルート直下のdist-test/tests/*.test.jsのみを実行し、last-projectはここに入る。tsconfig.test.json:13は3対象をコンパイル対象に含める。.github/workflows/ci.yml:59-71はnpm run check後、dist-test/testsの深さ2以上の*.test.jsを収集して実行するため、ネストした2ファイルはその対象。各工程の成功とCI実行が前提で、実行履歴は未確認。tsconfig.test-render.json:10だけでは.ts対象を収集しないが、前段のnpm testによるコンパイル出力を後段が使う。
- 報告（未検証）: tests/invite-acceptance/render.integration.test.ts:207 — A: 未認証readからログイン案内、機密らしい文字列の非表示、別タブとnoopener/noreferrerを検証。要求根拠spec:requirements/02-project-access.md:56-60。文字列の非表示テストはサーバ認可そのものの検証ではない。
- 報告（未検証）: tests/invite-acceptance/render.integration.test.ts:231 — A: トークン変更後に遅延した旧401応答が新PENDING画面を上書きしないことを検証。stale応答拒否のUI境界。
- 報告（未検証）: tests/invite-acceptance/render.integration.test.ts:259 — A: 送信中disabled、送信と再送の回数、再送時入力消去、コード前後空白除去、受諾成功表示とprojectsリンクを検証する主要経路。名前と異なり空コード拒否自体は試していない。
- 報告（未検証）: tests/invite-acceptance/render.integration.test.ts:316 — A: 初回SEND_FAILED後に再送を選び成功し入力欄へ復帰するリカバリーと、send/resendの呼出しを検証。
- 報告（未検証）: tests/invite-acceptance/render.integration.test.ts:352 — A: 初回SEND_FAILEDの後、再送がINVALID_INVITE/404の場合に初回発行へ戻って成功する分岐と呼出し回数、入力欄を検証。
- 報告（未検証）: tests/invite-acceptance/render.integration.test.ts:389 — A: 辞退は確認前にAPIを呼ばず、確認後1回呼び、辞退完了を参加成功と混同しない。
- 報告（未検証）: tests/invite-acceptance/render.integration.test.ts:420 — A: 読取失敗の案内、再読込時のaria-busy、2回目の読取成功と参加画面への復帰を検証。
- 報告（未検証）: tests/invite-acceptance/render.integration.test.ts:448 — A: 受諾404後の再読取でEXPIREDになった場合、コード誤りではなく期限切れを示し操作ボタンがないことを検証。
- 報告（未検証）: tests/invite-acceptance/render.integration.test.ts:484 — A: 同じ受諾404でも再読取がPENDINGならコード誤りとして扱い、aria-invalidと説明の関連付けを維持する対比分岐。
- 報告（未検証）: tests/invite-acceptance/render.integration.test.ts:518 — A: コード誤りの表示後、再送上限429で再送のみdisabledとし受諾を維持する。エラーからの継続操作を検証。
- 報告（未検証）: tests/invite-acceptance/render.integration.test.ts:553 — A: EXPIRED、INVALID_INVITE/404、ACCEPTEDそれぞれの文言とボタンなしを1登録テスト内で検証。spec:requirements/12-acceptance-scenarios.md:263-269の使用済み・期限切れに関係するが、実際の参加禁止はサーバ側の責務。
- 報告（未検証）: tests/invite-acceptance/render.integration.test.ts:589 — A: EXPIREDの結果パネルにstatus、polite live region、atomic、tabIndexおよび文言があることを検証。利用者に伝わる結果のアクセシビリティ境界。
- 報告（未検証）: tests/invite-acceptance/render.integration.test.ts:608 — A: 参加フローのlabelledby・focus可能性と辞退ダイアログのrole、modal、labelledby、describedbyを検証。
- 報告（未検証）: tests/invite-acceptance/render.integration.test.ts:633 — A: Escapeを抑止して辞退ダイアログを閉じ、起動ボタンにfocusを戻すキーボード操作を検証。documentはスタブであり実ブラウザでのfocus動作ではない。
- 報告（未検証）: tests/invite-acceptance/render.integration.test.ts:671 — A: TabとShift+Tabでダイアログ末尾・先頭からfocusを折り返すことを検証。focusはスタブによる検証。
- 報告（未検証）: tests/invite-acceptance/render.integration.test.ts:717 — A: 受諾時403 UNAUTHENTICATEDからログイン導線、再読込、コード送信画面への復帰を検証。read時401を扱う:207とは発生時点と復帰操作が異なる。
- 報告（未検証）: tests/last-project.test.ts:5 — A: localStorage取得自体が例外を投げる環境で保存が例外を漏らさず、読取がnullになることを検証。実際のナビゲーション全体の成功は直接検証しない。src/app/project-entry/last-project.ts:2-15、src/app/project-entry/project-entry.tsx:213およびsrc/app/projects/[projectId]/layout.tsx:212で利用され、未使用とは判断できない。
- 報告（未検証）: tests/manual-integration-confirmation/api.test.ts:20 — A: PR対象を実Browser API client経由でGET後にPOSTし、パス、メソッド、target全項目、GET応答のtaskVersion 7、CSRFヘッダを検証。fetchはスタブでネットワークやサーバ認可は検証しない。spec:requirements/04-workflow.md:226は手動指定を要求する。tests/project-dashboard/api.test.ts:387は別のconfirmIntegration候補/evidence入力であり、tests/manual-integration-confirmation/interaction.integration.test.ts:113はUIからスタブAPIへの対象引渡しなので、同一境界・故障を検出するB代替とは言えない。
- 報告（未検証）: 近接テストの差: tests/invite-acceptance/logic.test.ts:11-25は状態変換や正規化を直接検査するが、対象renderテストの画面・操作・非同期結果を観測しない。tests/invite-acceptance/api.test.ts:54-100は別のAPI層を検査する。よってこれらだけを根拠にBまたはEとはしない。対象renderはReact/ナビゲーションのshimを利用しており、実ブラウザ保証を主張しない。
- 報告（未検証）: Aは重要な振る舞いについて、調査した近接テストとの同一入力・結果・故障の完全重複を確認できなかったという判断であり、全リポジトリに重複が絶対に存在しない証明ではない。D、Fを示す条件や互換性・動的参照の証拠は確認していない。

## Follow-up

- なし
