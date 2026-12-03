# Protocol CI重複Compiler整理の受入

登録Repositoryの最終Workflowは、独立Typecheckの削除と最後の `npm pack --dry-run --ignore-scripts` への変更だけと確認した。公開prepare、scripts、exports、Source、依存、Test、ほかのCI工程と起動条件は保持した。

現在62入力のSHA-256 `2767bdcf8d18ba7379a294bedaa134824dee01261346fab95aa569222fb68ab2` と74生成物のSHA-256 `851e5f82b2f9a9752102a31296b2e1aa6a2a91be55d75190697495e426f99f14` は、受入済みC4のstrict Build・全190 Testと最終Package比較の記録に一致した。成功済みSuiteは繰り返していない。

Node.js 24.22.1／CIと同じnpm 11.9.0の局所比較で、packによる追加Compilerは1回から0回へ減少。wallは3.38→0.42秒、userは4.31→0.43秒、systemは0.41→0.11秒だった。74生成物のbytes、76配布メンバーとintegrityが一致し、全12公開入口のJS・宣言と抽出owner依存を含む。設定とnpm既定動作から数えるJob内Compilerは3回から1回になる。

`git diff --check` と[独立レビュー](../../../2026-10/23/20261023T042327Z-protocol-ci-final-review-20261023-slot-1-attempt-01.md)は成功し、修正要求はなかった。Jevの条件別結果はSATISFIED（0.95／0.94／0.85）。Coordinatorは元要求との対応、[Workerの実行報告](./20261023T041900Z-slot-1-attempt-02.md)、[実際の比較記録](./20261023T041422Z-coordinator-final-lifecycle.md)を別途確認し、共通CLIでACCEPTEDとした。自動保存エラーはない。

既存Node更新、契約抽出と別CI Worktreeを保持した。Hosted CI全体の時間・CPU負荷、実Git Consumerの再Install、親計画の最終統合は未実行。Commit、Push、PR作成は行っていない。
