# review-g2-central-rust-entrypoints 実行Summary

- Task: review-g2-central-rust-entrypoints
- Worker: slot-2
- Attempt: 20897f54-4589-437a-91cb-4b9753c41928
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-08T02:37:05.423Z

## 実行結果

指定範囲では、現行の中央運用コマンドから未移植の中央TypeScript入口を直接起動する経路は確認できなかった。旧TypeScriptファイルは既存試験から使用されており、旧Control Planeとの互換・復旧経路も残るため、Rust化済みという理由だけで撤去できない。

## 変更Path

- なし

## 検証

- 指定されたMakefile、package.json、deployment、CI、Rust運用ツール、移植台帳と要件の静的確認: 実施。読み取り専用の制約に従い、テスト再実行、変更、外部接続は行っていない。

## Findings

- 報告（未検証）: 【要件】requirements/10-deployment-and-quality.md:87-91 は中央Repositoryの対象運用ToolingをRust移植対象とし、WebはTypeScript／Next.jsを維持し、公開APIと永続形式の互換を求める。
- 報告（未検証）: 【Rust対応済み】package.json:11-22 と tools/awop-ops/src/main.rs:12-38 では、ローカル設定・Control Plane起動・DB操作、トレーサビリティ検査、移行・互換プローブ、配布検証の入口をawop-opsが受ける。Makefile:98-101, 118 もRust側のDB・Control Plane入口を呼ぶ。Control Planeの配布前検査・配布は deployment/staging/remote-preflight.sh:17-20 と両環境の配布処理でawop-opsを使用する。
- 報告（未検証）: 【TS試験として使用中】scripts/deployment/run-local-migration-verification.ts と scripts/deployment/run-local-application-compatibility.ts は scripts/deployment/migration-verification.test.ts:18, 26, 235 からimportまたは参照される。実運用入口 package.json:21-22 はRust側へ切替済みだが、これらのTSファイルを削除すると既存試験が影響を受ける。package.json:20 と .github/workflows/deployment-check.yml:39-45 は配布設定検査、Rust試験、TS配布fixtureをCIで実行する。
- 報告（未検証）: 【Web専用】tools/awop-ops/src/local/https.rs:136-138 のNode起動はWebのNext.js用。両環境のpreflight/deployスクリプトに残るNode処理にはWeb用の分岐がある。たとえば deployment/staging/remote-preflight.sh:17-20, 80 ではWebがawop-nodeを使用する。Nodeの残存を一律に未移植と判定しない。
- 報告（未検証）: 【G1後の撤去候補】Makefile:35-38, 103-106, 120-121 のlegacy setup、DB試験、Next起動、両環境のControl Plane systemd unitのNode fallback、および deployment/staging/remote-deploy.sh:463-475, 996 などの旧版復旧経路は現存する。tools/awop-ops/src/probe/migration.rs:314 は旧revisionに固定Prismaを使用し、compatibility.rs:6, 127-182 は旧Control PlaneのTS試験を実行する。G1完了だけで自動削除せず、旧配布物の復旧・移行条件とRust側の対応試験を確認する必要がある。
- 報告（未検証）: 【維持すべき既存検証】scripts/deployment/clean-deploy.test.ts:1036, 1471-1482, 1525, 1597, 1632 はRust配布、両環境のNodeなし事前検査、不正入力拒否、失敗した再試行での成功記録保持を扱う。同:2026-2059 は旧版への復旧とSchema互換性を扱う。scripts/deployment/production-workflow.test.ts:30-52, 136-189 はruntime選択、通知、preflightとrollbackの契約を扱う。これらは静的に確認した検証入口であり、今回の実行成功を意味しない。
- 報告（未検証）: 【提案】現時点では未移植の中央TS運用入口の実装群を新設せず、まず旧TSプローブを参照する試験の検査内容とRust側 tools/awop-ops/tests/probe_cli.rs の対応を照合する。そのうえでG1の復旧条件を満たす範囲から旧入口と試験を整理する。範囲の最終判断はCoordinatorに委ねる。
- 報告（未検証）: 【未解決】指定範囲だけでは、旧Control Planeの全実DB試験とRust試験のケース単位の同等性、G1完了、および保持すべき旧配布物の終了条件を確定できない。docs/migrations/rust/feature-inventory.md:127-143 も旧TS試験の個別照合を必要としている。確定には対象の正式Ticket、互換性台帳、所有Repositoryの現行CIと試験、復旧方針の確認が必要。

## Follow-up

- なし
