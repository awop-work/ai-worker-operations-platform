# test-audit-web-batch-025 実行Summary

- Task: test-audit-web-batch-025
- Worker: slot-2
- Attempt: 0fae374d-df73-41aa-ae1c-c0f3701b4f55
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-19T15:26:29.429Z

## 実行結果

静的調査による分類: 宣言11件、通常の登録実行ケース11件。A 9、U 2、B/C/D/E/F 0。ループによるテスト登録はなく、1テスト内に5入力の反復検証がある。実行状態と検出価値は別軸であり、CIに収集されることとテストの価値は同義ではない。テスト実行・ファイル変更は行っていない。

## 変更Path

- なし

## 検証

- 静的調査: 対象テスト、package.json、tsconfig.test.json、tsconfig.test-render.json、.github/workflows/ci.yml、関連ロジックおよびテストを参照: 11宣言を確認。テスト実行は禁止されているため未実行。

## Findings

- 報告（未検証）: 【CI・登録数】tests/request-center/logic.test.ts は3宣言3ケース、tests/request-center/render.integration.test.ts は8宣言8ケース。render.integration.test.ts:244 の配列ループは test() の外側での動的登録ではなく、1ケースの中で query={}、{tab:'new'}、{tab:'mine'}、{tab:'unknown'}、{tab:['mine','new']} の5入力を順に検証する。途中で失敗すれば後続入力は検証されない。
- 報告（未検証）: 【CI】.github/workflows/ci.yml:59-71 は npm run check 後に dist-test/tests 以下のネストされた *.test.js を収集する。package.json:16-17 と tsconfig.test.json:9-14 により check の test 段階が対象の .ts ファイルを dist-test にコンパイルする。tsconfig.test-render.json:1-10 は別途 .tsx テストをコンパイルする。先行ステップ成功を前提に対象は収集対象であり、実際のCI成功や実行結果は未確認。D該当と判断できる根拠はない。
- 報告（未検証）: tests/request-center/logic.test.ts:15 — U: 空白、NULを含む文字列、前後空白付き正常文字列についてそれぞれ EMPTY、INVALID_CHARACTERS、trim後の値を検証。入力境界の回帰を検出できるが、単独の内部ヘルパー検査を必須の公開契約・重要フローとする根拠、同じ故障を検出する安定した代替の双方が不足。
- 報告（未検証）: tests/request-center/logic.test.ts:27 — A: 同一Requestについて version 2 の後に古い version 1 を与え、1件かつ version 2 を保持することを確認。古いコピーによる表示退行を検出する固有のstale防止境界。ネットワーク応答の競合自体や認可を検証するものではない。
- 報告（未検証）: tests/request-center/logic.test.ts:37 — A: Project IDとRequest IDの両方にスラッシュを含め、各パスセグメントのエンコード結果を検証するリンク契約。通常IDを使うrender.integration.test.ts:293のリンク検査ではこの故障を検出できない。
- 報告（未検証）: tests/request-center/render.integration.test.ts:215 — U: main、見出し、戻りリンク、非公開案内、タブのARIA、ラベル、初期パネル、不要文言・loading非表示等を一括検証。画面初期表示に価値はあるが、各表現が固有の必須契約か、同一境界を他がカバーするかは未確定。単なる文言変更でも失敗しうる。
- 報告（未検証）: tests/request-center/render.integration.test.ts:244 — A: 上記5種類のqueryに対する初期タブとprojectIdを検証し、さらにmineからの復帰表示、プレビュー、再開リンク、APPROVED・別ユーザー・別Projectの非表示を確認。keyboardケースと一部重なるが、URL入力による初期化と復帰表示は別境界。画面側フィルターは認可保証ではない（src/app/request-center/request-center-logic.ts:33-36、spec requirements/09-interface-and-artifacts.md:33）。
- 報告（未検証）: tests/request-center/render.integration.test.ts:297 — A: ArrowRightでmineへ、ArrowLeftでnewへ切り替え、ARIA選択・パネルと本人の非公開一覧、除外対象を検証。:244 と一覧の一部は重複するが、キーボード操作からの状態遷移は別の重要な利用経路。フォーカス移動はこのテストでは検証しない。
- 報告（未検証）: tests/request-center/render.integration.test.ts:340 — A: 新規Request作成後、trimされた初回メッセージ送信、作成中表示、完了表示、詳細リンクとrouter遷移を確認。APIはモックなのでControl Planeの永続化・実際の非公開認可は保証しない。
- 報告（未検証）: tests/request-center/render.integration.test.ts:375 — A: createRequest の NOT_FOUND を新規作成操作の失敗として表示し、Request詳細の不存在と誤認させないことを確認。ユーザーの次の行動に関わる異なるエラー境界。
- 報告（未検証）: tests/request-center/render.integration.test.ts:400 — A: 作成成功後の初回回答 UNAVAILABLE で本文と再送UIを保持し、再送成功時にcreateが1回のままsendが2回となることを確認。途中失敗からの復帰とクライアント側の重複作成防止を検出するが、サーバー側の冪等性は検証しない。
- 報告（未検証）: tests/request-center/render.integration.test.ts:440 — A: サーバーの REQUEST_INVALID に対して入力本文を保持し、空白入力扱いや別操作のエラー表示をしないことを確認。:375 は異なるエラー入力で本文保持を検証せず、同一境界の代替ではない。
- 報告（未検証）: tests/request-center/render.integration.test.ts:460 — A: RUNNER_UNAVAILABLE 時にRunner接続案内と本文保持、権限警告の非表示、disabledボタン非存在を確認。tests/request-center/api.test.ts:156-162 はAPIの理由変換を検証するが、表示・復帰操作の境界は代替しない。

## Follow-up

- Uの2件は、正式Ticketの具体的受入条件と他テストの同一入力・観測結果・故障に対する網羅を照合してから整理対象を決める。
- 基準commit 5583733c9cd364f7ea29028c2b09e6de6e3f7992 は依頼側の申告であり、この環境ではGit実行手段がなく現在のHEADや差分を独立確認していない。後続変更の証拠は観察していないが、同一snapshotの保証はない。
