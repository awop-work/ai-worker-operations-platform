# review-g2-central-migration-test-retirement 実行Summary

- Task: review-g2-central-migration-test-retirement
- Worker: slot-1
- Attempt: 0a64b88e-e19c-4e39-b1ed-39e329f459d1
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-08T02:48:18.856Z

## 実行結果

旧TSプローブ参照をケース単位で照合した。Rustには移行段階の失敗停止・最終DB cleanup、明示opt-in、リモートDB拒否、DATABASE_URL非代用の回帰がある。一方、DB対象の残る拒否条件、完全一致確認、Migration履歴・schema export、互換fixtureと非skip判定などには対応するRust回帰が確認できない。Workflow試験7件は中央の配布試験として維持する。

## 変更Path

- なし

## 検証

- 指定されたTS試験・プローブ、RustプローブとCLI試験、deployment-check.yml、feature-inventory.mdの静的照合: 実施。既存試験の再実行、DB・Docker起動、外部接続、ファイル変更は行っていない。

## Findings

- 報告（未検証）: 引継ぎ済み: migration-verification.test.ts:80の確認後の各Migration段階の失敗停止、最終DB cleanupの試行・失敗扱い・成功経路は、tools/awop-ops/src/probe/migration.rs:281,319に対応する。ただし旧試験が含む確認前のPrisma schema validation失敗と一時ディレクトリcleanup失敗は同じRust回帰では検証されない。
- 報告（未検証）: 引継ぎ済み: migration-verification.test.ts:187の明示opt-in拒否部分、:43のリモートホスト拒否部分、:400のDATABASE_URL非代用は、両プローブについてtools/awop-ops/tests/probe_cli.rs:58,99,114が検証する。エラー出力への接続情報混入も同CLI試験のrefusedヘルパーで検査する。
- 報告（未検証）: Rust回帰不足: migration-verification.test.ts:28,43の安全なloopback・専用DB受理、および専用名以外、非public schema、余分なqueryの拒否は、tools/awop-ops/src/probe/mod.rs:28の実装にはあるが、指定範囲のRust試験には対応ケースがない。:64の完全一致確認もmod.rs:82に実装はあるが、末尾空白・別名の拒否回帰がない。
- 報告（未検証）: Rust回帰不足: migration-verification.test.ts:248のappend-only成功・既存Migration削除・checksum変更の拒否は、tools/awop-ops/src/probe/migration.rs:531の比較処理に対応する試験がない。:264の固定commitからのschema.prisma、models/*.prisma、lock、SQLのexportと対象外ファイル除外・checksum・権限も、tools/awop-ops/src/probe/mod.rs:157の実装に対応する回帰が確認できない。
- 報告（未検証）: Rust回帰不足: migration-verification.test.ts:220のfixture guardまたはseed変更時に書き換えない保証は、tools/awop-ops/src/probe/compatibility.rs:49に実装されるが試験がない。:187の1件成功・0件skip判定もcompatibility.rs:173-189に実装されるが、skipや件数不一致を拒否する回帰がない。
- 報告（未検証）: Rust回帰不足: migration-verification.test.ts:234の固定prior／target、確認後の実行、対象test指定、Prisma生成・compile・alias rewrite、PENDING検証、一時領域cleanupは、tools/awop-ops/src/probe/compatibility.rs:4,63,120,193に相当処理があるが、それらの結合を守る試験は指定範囲にない。旧TSのソース文字列照合をそのまま移す必要はなく、実質的な固定対象・実行順・選択・cleanupを検証する。
- 報告（未検証）: Rust回帰不足: migration-verification.test.ts:71,168,179,201,209のうち、正常・エラー時の診断文言や出力整形だけの差は対象外。ただし失敗した子プロセスの生出力・接続情報を漏らさない性質は安全性として維持する必要があり、tools/awop-ops/tests/probe_cli.rs:27は入口拒否時のみを検査する。実際の失敗stageやGit失敗の秘匿回帰は確認できない。
- 報告（未検証）: Web・Workflowの残存: migration-verification.test.ts:313,330,343,355,368,374,393の7件は、Build時のWeb経路、OAuth credential設定、sourceとartifactの識別、権限付き検査順序、schema directory、配布順序・artifact経路、remote Prisma validation/statusを対象とする。旧プローブ撤去とは独立して維持し、配置変更時もCIで実行させる。各対象Workflowやスクリプトの現行実態は読取範囲外のため、このレビューでは文字列検査の現行適合性まで判定していない。
- 報告（未検証）: 次の一回の統合範囲の提案: Rustの既存probeモジュール内試験またはprobe_cli.rsに、専用DB受理・拒否と完全一致、Migration履歴比較と固定commit schema export、fixture変更時の非書換え、TAP非skip、失敗stageの秘匿、確認前失敗と一時cleanup失敗、および固定互換経路の実質的な結合を追加する。DB接続やDockerを必要としないfixture・注入境界で検証し、既存の段階失敗試験や診断文言だけの試験は重複させない。
- 報告（未検証）: CIの実行箇所: .github/workflows/deployment-check.yml:41-45はtools/awop-ops/cargo testの後にnpm run test:deploymentを実行する。Rust回帰は前者、維持するWorkflow試験は後者に残す。npmスクリプトの具体的なファイル列挙は指定読取範囲外のため、試験移動時にはその接続確認が必要。

## Follow-up

- なし
