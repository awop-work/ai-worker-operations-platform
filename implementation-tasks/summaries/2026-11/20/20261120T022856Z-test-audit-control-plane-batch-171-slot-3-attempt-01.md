# test-audit-control-plane-batch-171 実行Summary

- Task: test-audit-control-plane-batch-171
- Worker: slot-3
- Attempt: 2d338637-99b0-47b5-8fb7-68a8ef2aab38
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-20T02:28:56.962Z

## 実行結果

静的調査で14宣言・14実行時ケースを確認した。一次分類はD 5件、U 9件、A/B/C/E/F 0件。DはCIでの実行状態を示し、テストの価値が低いことを意味しない。残る9件は検出内容を特定したが、同一境界・結果・障害を検出する代替の有無を十分に比較できず、A/B等の確定を保留した。テスト実行・ファイル変更・外部接続はしていない。

## 変更Path

- なし

## 検証

- 静的なファイル読取・参照検索: 14件の宣言とCI構成を確認。テスト実行は禁止されているため未実施。

## Findings

- 報告（未検証）: 対象4ファイルにはトップレベルのtest宣言が計14件あり、登録を生成するループやパラメータ化testはない。各test内のループは複数入力に対する逐次アサーションであり、独立の実行時ケースは生成しない。登録展開パラメータはなし。
- 報告（未検証）: CI: .github/workflows/ci.yml:33-39 はRUN_DATABASE_INTEGRATION=0でnpm run checkを実行する。package.json:51-53のbuildとregular runner、scripts/quality/run-compiled-tests.ts:44-60,71-125のdist内*.test.js探索が入口。tsconfig.repository-remaining.json:80はmembershipを、tsconfig.control-plane-tests.json:156-157はpr-integration-databaseを明示的に含む。database-gate-test-paths.ts:11-13,126-153の除外はintegrationに限るため、これらのunitテストは通常チェック対象。
- 報告（未検証）: opaque-identifierとpersistence-rejection-signalsのテストは、通常ビルド対象のtsconfig.repository-maintenance.json:28-37、tsconfig.repository-remaining.json:33-104、tsconfig.control-plane-tests.json:38-160のincludeに含まれず、対象ファイル名への参照検索も一致なし。クリーンなビルド出力では通常CIに登録されないためD。ただし、既存distの残存物や未確認の別経路がある環境での実行実績までは確定できない。
- 報告（未検証）: tests/unit/membership-repository.test.ts:269 — U: lifecycle uses the issued Project Context and shared fences。作成、role変更、leaveの状態・version・audit内容・イベント凍結・同一transactionを複合検証。重要なlifecycle/audit候補だが、実DB保証や同一故障を捉える代替の一意性は未確認。
- 報告（未検証）: tests/unit/membership-repository.test.ts:345 — U: validates optional Project access mutation callbacks。無効なport 5種類、個別callbackを持つ有効port 3種類、必須port不足の拒否を1ケース内で検証。production wiring上の必須性と代替検出を未確認。
- 報告（未検証）: tests/unit/membership-repository.test.ts:367 — U: Project creators cannot be demoted。自分/他admin、MEMBER/VIEWER、safety有効/無効の3操作を拒否し、role/version不変、callback不発、audit不追加を確認。認可上重要だが同一境界の代替を未照合。
- 報告（未検証）: tests/unit/membership-repository.test.ts:426 — U: cross-project, stale, revoked, and old-generation mutations fail closed。異なるproject、version不一致、REVOKED後leave、古いgenerationを拒否し、状態とaudit件数を確認。代替テストの一致は未確認。
- 報告（未検証）: tests/unit/membership-repository.test.ts:502 — U: unissued project objects and unsafe audit input are rejected without disclosure。偽context、危険metadata、余分なprojectId、不正userIdの拒否と秘密非開示、行未作成を確認。代替検出は未確認。
- 報告（未検証）: tests/unit/membership-repository.test.ts:561 — U: audit sink failure rolls back each membership mutation。fake transactionのrollbackでrole変更とcreateについて状態不変を確認する。名前と異なりleave失敗は試しておらず、実DBのatomicityは証明しない。
- 報告（未検証）: tests/unit/membership-repository.test.ts:594 — U: role and version inputs are validated before opening a transaction。未知roleと負versionを拒否し、fake transactionが開かれないことを確認。入力検証の代替を未照合。
- 報告（未検証）: tests/unit/opaque-identifier.test.ts:6 — D: opaque identifiers reject whitespace, controls and path separators。reject入力は空、空白、改行、NBSP、BOM、NUL、DEL、スラッシュ、バックスラッシュ、null、数値の11種、acceptはASCII識別子2種、ゼロ幅文字入り、Unicodeの4種。実行されれば入力境界の価値があり得る。
- 報告（未検証）: tests/unit/opaque-identifier.test.ts:15 — D: opaque identifier length is bounded in UTF-16 code units。ASCII 512/513、絵文字256/257、上限指定2048/2049を確認。重要な境界値検証であることとCI未登録は両立する。
- 報告（未検証）: tests/unit/opaque-identifier.test.ts:24 — D: bounded non-whitespace strings retain path separators when allowed。スラッシュ/バックスラッシュ許可、空白/NUL拒否を確認。
- 報告（未検証）: tests/unit/opaque-identifier.test.ts:31 — D: ASCII identifiers retain their character and length boundaries。accept 3値、reject 9値、明示上限1024/1025の2値を確認。acceptはabc、記号混在、長さ512；rejectは空、先頭ハイフン、非ASCII、2種のパス区切り、改行、Unicode改行、長さ513、null。
- 報告（未検証）: tests/unit/persistence-rejection-signals.test.ts:12 — D: invalid resubmission remains a 400 and cannot start a transaction。空入力でrepository error codeとHTTP 400、transaction未開始、同文の通常Errorとの区別を確認。HTTP境界・fail-closedの価値とCI未登録は両立する。
- 報告（未検証）: tests/unit/pr-integration-database.test.ts:5 — U: integration database guard accepts only loopback awop_test。許可hostはlocalhost、127.0.0.1、[::1]；拒否は未指定、不正URL、https、remote、別DBの5種。誤ったDB接続防止に関わるが同等代替の有無は未確認。
- 報告（未検証）: tests/unit/pr-integration-database.test.ts:15 — U: mandatory database TAP requires nonempty success with no skips or ambiguous summaries。正常TAPと、空、pass不一致、skip、重複summary、テスト数ゼロの5不正入力を確認。必須DB gateの誤成功防止に関わるが代替の有無は未確認。
- 報告（未検証）: 対象の要件背景としてspec requirements/01-overview.md:119-126はMembership・権限検査と監査保存を挙げる。静的調査のみで、実際のCI結果や全代替テストとの照合は未確認。指定baseline 926772ffe2e8b13644de942190671860012db6c7からの後続変更の有無は確認できていない。

## Follow-up

- 9件のUについて、同一入力境界・観測結果・想定故障を持つ既存テストを照合し、A/B/Cを確定する。
- CIでDとした5件について、クリーンcheckoutでのコンパイル出力と実際のCI test listingを別途確認する。
- 現在のHEADと指定baselineの一致を確認する。
