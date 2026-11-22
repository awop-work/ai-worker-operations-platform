# test-audit-web-batch-013 実行Summary

- Task: test-audit-web-batch-013
- Worker: slot-1
- Attempt: f35fafb2-994d-49b2-ac38-316cf59513ec
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-19T15:04:33.982Z

## 実行結果

静的調査の結果、対象は宣言8件・実行時登録8件で、動的生成やパラメータ展開はない。主分類は A:8、B:0、C:0、D:0、E:0、F:0、U:0。分類は各テストの主たる検出価値であり、CI実行可否とは独立する。ファイル変更・テスト実行なし。基準 5583733c9cd364f7ea29028c2b09e6de6e3f7992 に対し、提供された開始時Git情報は短縮ID 5583733 と一致するが、完全なHEADや後続変更は独立検証していない。

## 変更Path

- なし

## 検証

- 静的閲覧: 対象テスト、package.json、CI workflow、test tsconfig、render harness・loader、関連テストと実装: 8個の明示的test宣言を確認。ループ登録・データ駆動登録なし。CI収集経路を静的に追跡。テストおよびコマンド実行なし。

## Findings

- 報告（未検証）: tests/project-dashboard/project-entry.render.integration.test.ts:27 — A: membershipが2件あると先頭IDのスラッシュをエンコードして置換遷移し、先頭名の遷移中表示を出し、2件目や一覧選択を表示しない。複数アサーションで初期入場のルーティングと表示を検出する。
- 報告（未検証）: tests/project-dashboard/project-entry.render.integration.test.ts:44 — A: 1ケース内で空membershipと読取失敗の2入力を検証。前者は作成フォーム・空表示・遷移なし、後者はalert・エラー・再試行表示・遷移なしを検出する。再試行ボタンの実操作や実際の復旧は検証しない。tests/current-user/render.integration.test.ts:327は読取失敗時のユーザー領域とalertを検証するが、空状態・作成表示・再試行・遷移抑止まで同じ境界をカバーしないためBではない。
- 報告（未検証）: tests/project-dashboard/project-entry.render.integration.test.ts:74 — A: membership取得時のUNAUTHENTICATED入力で、ログイン状態・リンク・/loginへの置換遷移を検証し、再試行がないことを確認する。UIの認証エラー対応でありサーバー認可そのものの検証ではない。
- 報告（未検証）: tests/project-dashboard/project-entry.render.integration.test.ts:91 — A: current-user取得失敗と空membershipの組合せで、エラーメッセージとメニュー内ログアウト項目の存在を確認する、復帰手段の表示契約。静的マークアップ上の存在のみであり、メニュー展開、可視性、ログアウト操作の成功は検証していない。
- 報告（未検証）: tests/project-dashboard/project-entry.render.integration.test.ts:134 — A: 同一ユーザーで記憶を2回更新し、有効な最新membershipである2番目のProjectへのエンコード済み遷移と名前表示を検証する。実際のOAuth再ログインではなく、ストレージと即時応答を使った入場処理である。
- 報告（未検証）: tests/project-dashboard/project-entry.render.integration.test.ts:144 — A: 記憶されたIDが現在のmembershipに含まれない場合、先頭の現在membershipへフォールバックすることを検証する。削除と権限剥奪は同じ欠落ID入力で表現され、サーバー側の削除・認可動作は実行しない。
- 報告（未検証）: tests/project-dashboard/project-entry.render.integration.test.ts:152 — A: 別ユーザーの保存先が現ユーザーへ継承されず、先頭membershipへフォールバックすることを検証する。tests/last-project.test.ts:5はストレージ無効時の例外抑止を扱い、同じアカウント分離やルーティングを検証しない。
- 報告（未検証）: tests/project-dashboard/project-entry.render.integration.test.ts:160 — A: membership取得済みでもcurrent-user応答が未解決の場合、記憶先を含めて遷移しないことを検証する。解決後の遷移や実時間の非同期競合はこのケースでは検証しない。
- 報告（未検証）: CI経路: package.json:16-17 の npm run check はまず tsconfig.test.json:13 の tests/**/*.ts をコンパイルし、トップレベルのテストだけを node --test に渡す。対象のネスト済み .ts はこの時点では実行されないが、.github/workflows/ci.yml:59-71 は続くUI integrationステップで tsconfig.test-render.json:10 のTSXをコンパイルし、dist-test/tests 配下の2階層目以降の *.test.js をfindして実行する。対象.jsは前段のコンパイル生成物として収集される構成で、前段の失敗や環境による中断は未観測。Dを裏付ける常時未実行条件は見つからない。
- 報告（未検証）: 実境界の限界: tests/project-dashboard/render-harness.ts:12-24 はReact静的レンダリングと同期effect shimを使い、tests/project-dashboard/immediate-promise.ts:1-31 は即時thenableでAPIを代替する。ブラウザー、実ネットワーク、実際のrouterやOAuthを検証していない。Aはこの限定されたUI統合境界の検出価値であり、実境界の保証を示すものではない。
- 報告（未検証）: 重複・価値の判定は対象・関連候補の静的照合に基づく。全リポジトリ全ケースとの完全な同値性は実証していない。B/Eには一致する代替テストを特定できず適用しない。古い契約または到達不能経路である根拠も見つからずFは適用しない。

## Follow-up

- なし
