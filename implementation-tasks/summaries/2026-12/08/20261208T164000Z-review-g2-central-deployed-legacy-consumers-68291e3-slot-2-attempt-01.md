# review-g2-central-deployed-legacy-consumers-68291e3 実行Summary

- Task: review-g2-central-deployed-legacy-consumers-68291e3
- Worker: slot-2
- Attempt: 30215bbc-7422-4e32-96c2-828154e1e1a9
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-08T16:40:00.001Z

## 実行結果

spec 68291e3 の静的な呼出し経路では、旧中央 TypeScript プローブ2本の撤去後も、Staging・本番とも配布ワークフローの必須検証ジョブに Node／TypeScript 依存が残る。Rust Control Plane の preflight・配布本体は Rust CLI を呼び、通常経路で旧プローブを呼ばない。Web の Node 経路は別条件で残る。

## 変更Path

- なし

## 検証

- git show / git grep 68291e3 と対象 Summary のローカル読取: 配布 Workflow、条件分岐、Rust CLI と撤去候補を照合。以前の試験は再実行せず、外部接続も行っていない。

## Findings

- 報告（未検証）: 観察: [.github/workflows/deploy-staging.yml:24]([local path omitted] と [.github/workflows/deploy-production.yml:24]([local path omitted] の 68291e3 では、共通 validate ジョブが Node の設定、npm ci、npm run check:deployment、npm run test:deployment を実行し、後続 plan/build はその成功を待つ。撤去候補は旧プローブに関する試験を分離し、配布契約の TypeScript 試験7件を残すため、この Node／npm／TypeScript 実行条件は残る。Rust CLI は検査プローブの置換先だが、残存する配布検証ジョブ全体の置換先は確認できない。
- 報告（未検証）: 観察: [AWOP-10-02-C1 撤去候補]([local path omitted] は旧 TypeScript プローブ2本の撤去と配布試験の維持を記録する。対応する Rust 側は tools/awop-ops/src/probe/migration.rs と compatibility.rs。後者は固定旧アプリの互換性検査時に Node から Prisma Client 生成、TypeScript コンパイル、旧テストを呼び、前者も Node から Prisma を呼ぶ。ただしこれは明示的なローカル検査経路で、通常配布ワークフローからの呼出しは確認されない。
- 報告（未検証）: 観察: 68291e3 の deployment/{staging,production}/preflight.sh と deploy.sh は Control Plane の場合、Node のバージョン実行や Node 製 manifest 処理の分岐を避け、awop-ops を呼ぶ。remote-preflight.sh と remote-deploy.sh も Rust 分岐では awop-ops と awop-db を用いる。一方 .nvmrc の読取と形式確認は残るが、それ自体は Node プロセスの呼出しではない。
- 報告（未検証）: 観察: Web は両 Workflow の別条件で Node runtime の用意、npm 依存導入、ビルド、パッケージングを行う。旧 Node Control Plane への復旧や旧 Release を対象とした条件付き Prisma 呼出しもスクリプトに存在するが、通常の Rust Control Plane 配布とは区別する。

## Follow-up

- なし
