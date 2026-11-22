# test-audit-web-batch-005 実行Summary

- Task: test-audit-web-batch-005
- Worker: slot-3
- Attempt: 9e5d7227-e3ba-4ed8-a2e5-586a5e5c5dc4
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-19T14:43:05.897Z

## 実行結果

静的監査: 11宣言・11登録テスト。主分類 A=9、U=2、B=C=D=E=F=0。ループはテスト登録を増やさず、同一テスト内の複数入力を検証する。実行状態と検出価値は別軸であり、両者は重複し得る。テストは実行していない。

## 変更Path

- なし

## 検証

- 静的なファイル閲覧・検索: 対象宣言、CI設定、代替テスト、関連要件を確認。外部接続・テスト実行・ファイル変更は行っていない。

## Findings

- 報告（未検証）: CI: package.json:16-17 は通常の test で dist-test/tests 直下のテストを実行し、display-version.test.ts が対象。.github/workflows/ci.yml:59-71 は check 後に dist-test/tests の2階層以上の *.test.js を find して実行するため、current-user と help の対象ファイルも通常は対象。tsconfig.test.json:13 および tsconfig.test-render.json:2-10 を確認。先行する install/check が失敗した場合は後続 step に到達しないが、恒常的な未実行の証拠ではない。CI実績は未確認。
- 報告（未検証）: tests/current-user/render.integration.test.ts:105 — U: 成功DTOの表示名、領域ラベル、不要ラベルや userId/email の文字列不在を検査。入力には実際の email 等の余分なフィールドがなく、DTO漏洩を十分検出するとは言えない。他テストとの完全重複または本質的な独自性は未確定。
- 報告（未検証）: tests/current-user/render.integration.test.ts:118 — U: 成功した利用者表示でメニューの aria-controls、閉じた aria-expanded、hidden、子コンテンツのマウントを検査。tests/console-navigation/navigation.render.test.tsx:113-145 も閉じたメニュー内の project switcher を検査するが、成功した利用者と注入コンテンツの入力・観測が完全一致せず B とは断定できない。
- 報告（未検証）: tests/current-user/render.integration.test.ts:132 — A: 実メニュー構成における Runner 開閉部の初期 hidden、aria-expanded、内容非表示、プロジェクト切替とログアウトの存在を確認。構造順やクラスも併せて検査。所有者認可やダウンロード内容そのものの検証ではない。tests/current-user/interaction.integration.test.ts:285 は操作後の別経路。
- 報告（未検証）: tests/current-user/render.integration.test.ts:189 — A: メニューを開く前に project API の名前が callback に渡り、表示名が hidden メニューに描画されることを確認。ヘッダーへのデータ供給というフローの接続を検出する。
- 報告（未検証）: tests/current-user/render.integration.test.ts:210 — A: 未解決、UNAUTHENTICATED、UNAVAILABLE の3入力で、loading のアクセシビリティ、名前の非表示、ログイン不能表示と retry 不在、取得失敗時の alert と retry を区別する。
- 報告（未検証）: tests/current-user/render.integration.test.ts:241 — A: 401 UNAUTHENTICATED のみログイン要求、403 ACCESS_DENIED・503 UNAVAILABLE・成功では追加要求しないこと、アンマウント後の遅延401を無視することを確認。tests/unauthenticated-login-redirect.test.ts:40 の共有provider経由401は部分的に重なるが全入力・stale境界を覆わない。
- 報告（未検証）: tests/current-user/render.integration.test.ts:294 — A: API・callback の依存変更後に以前の保留401が解決しても旧・新いずれのログイン要求も生じないことを検査。:241 のアンマウント境界とは異なる。
- 報告（未検証）: tests/current-user/render.integration.test.ts:327 — A: ProjectEntry の membership取得失敗時に利用者名と参加プロジェクト領域と alert が共存することを検査。tests/project-dashboard/project-entry.render.integration.test.ts:44 は同じ失敗の回復表示を検査するが、利用者名の保持を検査しない。
- 報告（未検証）: tests/display-version.test.ts:5 — A: 0→1、1→2、Number.MAX_SAFE_INTEGER→9007199254740992 を検査。requirements/08-maps.md:126 は内部0始まりを表示1始まりに変換し内部更新番号を変えないと規定。テストは数値から文字列への変換を検査するが、API値が変わらないことを直接検査しない。
- 報告（未検証）: tests/help/navigation.test.ts:9 — A: 旧 /help と /runner/setup の redirect を検査。modulePath/destination はそれぞれ ../../src/app/help/page.js→/help/runner/commands、../../src/app/runner/setup/page.js→/help/runner/setup。各々 project/blue のURLエンコード維持と、undefined・[project-1, project-2]・[URL omitted] の除外を確認し、replace・307 digest も検査。計8組の入力は1登録テスト内の反復で、初回失敗後は後続未実行。互換性を考慮し F とはしない。
- 報告（未検証）: tests/help/navigation.test.ts:24 — A: activePage=setup、commands の各々で2つの文脈付きリンク、唯一の aria-current と正しい対象、本文を検査。追加で activePage=setup、projectId=null のときクエリ非表示を検査。3描画は1登録テスト内の反復・追加 assertion。
- 報告（未検証）: 全対象にループによる test()/it() 登録はない。current-user 8、display-version 1、help 2。A判定は対象の観測される振る舞いと調査した代替の範囲に基づく暫定的な独自性判断であり、全リポジトリの全ケースとの完全な非重複の証明ではない。B/E は同一入力境界・結果・故障を満たす代替を特定できず、D は実行不能の根拠がない。
- 報告（未検証）: 描画テストは tests/project-dashboard/render-harness.ts:12-24 と render-react-shim.ts:126-139 の同期 effect shim を使い、実ブラウザや実React effect schedulingを検証しない。提示された会話冒頭のブランチ情報は baseline 短縮値 5583733 に一致するが、現在のHEAD・その後の差分は独立確認できていない。

## Follow-up

- なし
