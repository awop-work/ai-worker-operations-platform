# g2-control-plane-legacy-owner-audit 実行Summary

- Task: g2-control-plane-legacy-owner-audit
- Worker: slot-1
- Attempt: a9fc9c19-79b5-4b4c-8609-d4c9d7cceab3
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T06:26:40.328Z

## 実行結果

固定コミットの旧TS起動入口、CI参照、Rust release archive生成を確認した。ただし、指定された読取範囲には中央のProduction配布実装とG1/G2の完了条件が含まれず、Production packageの実際の入口や削除可能性は確定できない。

## 変更Path

- なし

## 検証

- git rev-parse origin/develop origin/develop^{tree} c81dc98fc376^{tree} HEAD HEAD^{tree}: origin/developはc81dc98fc3767c565a9800e72a165be844a813f8、固定treeは7c82ef100516c2eca94a5f4700882f78b7adfe9c。HEADは3dc0c73554354d78095da29ef63d72f339b6bad8、treeはe31abf4ec5d955585df11cb2739e23a8b12620b2。
- git status --short --untracked-files=no -- package.json .github/workflows deployment scripts crates/awop-control-plane/Cargo.toml: 作業ツリーではpackage.json、.github/workflows/ci.yml、.github/workflows/task-workflow-continuity.ymlに変更がある。以下の行番号と内容はすべて固定コミットのgit内容に基づく。未追跡ファイルは確認対象外。

## Findings

- 報告（未検証）: 観測: package.json:12-24の実名はdev、build、build:web、build:web:compiled、build:repository、startなど。devはnext dev、startはNEXT_MANUAL_SIG_HANDLE=1 next start -p 3001、buildはWebとrepositoryの両方を構築する。deployment/staging/systemd/awop-control-plane.service:12-20はnpm startを経由せず、Next CLIをnodeで直接起動するStaging設定である。
- 報告（未検証）: 観測: .github/workflows/ci.yml:33-39はnpm run checkを呼び、package.json:51-56ではその中にTS repository build、各品質検査、lint、Web型検査、通常テスト、Next buildが含まれる。同workflow:180-244のPR用critical database gatesは21個の明示されたTS integration testファイルと、別のResult continuation 1ファイルを指定する。同:251-290の手動intake gateは4ファイル、同:297-338の手動database gatesは3グループを指定する。.github/workflows/task-workflow-continuity.yml:31-54もPrisma生成・migrationとTSの実DBテストを呼ぶ。これらの件数は指定された入口の数であり、実行成功数やRustとの機能一致率ではない。
- 報告（未検証）: 観測: .github/workflows/ci.yml:53-93はRustのfmt、clippy、workspace test、release buildの後、Linux x64でawop-package-releaseを2回呼びarchiveの再現性とchecksumを検査する。同:95-173は隔離PostgreSQLを用いRust DB contract testsを指定する。Cargo.toml:7-8とpackage.json:58-60は同じ固定protocol commitを参照する。これはrelease archiveのCI生成を示すが、Productionに配布・起動される入口の証明ではない。
- 報告（未検証）: 観測: .github/workflows/notify-production-deploy.yml:14-42はmainへのマージ後に中央Repositoryのdeploy-production.ymlへ対象とsource SHAを渡す通知であり、Production packageの作成内容や起動コマンドは記述していない。Staging通知も同様に中央workflowへdispatchする（.github/workflows/notify-staging-deploy.yml:12-34）。提示されたrequirements/10-deployment-and-quality.md:91は公開APIと永続形式の維持、および段階的切替条件が別の互換性検証記録にあると述べる。
- 報告（未検証）: 提案: 旧TSのdev、Next build/start、Staging systemd入口はG2で廃止を検討する候補として列挙できるが、現在のCIとStaging設定に参照があるため、同時に代替入口と呼出元の切替を確認するまでは削除可能と断定できない。TSのintegration gatesとload測定は比較候補として維持し、対応するRust契約・実DB検証および移行受入の証拠を確認してから個別に廃止する。scripts/load/README.md:27-33はhealthやsynthetic測定が認証済み製品操作やProduction capacityの証拠ではないことを明示しており、単独で同等性の証拠にはできない。
- 報告（未検証）: 未確定: protocol共通契約と既存永続形式は要件上維持対象だが、特定の旧TSスクリプトを恒久依存と判定する根拠は確認範囲にない。Rust archiveの構成、中央Production配布と起動、G1完了基準、各TS gateとRust testの対応・成功実績は未検証。Gitの実行時に一時キャッシュ作成不可の警告が出たが、上記の読み取りコマンドは結果を返した。

## Follow-up

- Production package入口とG1/G2の削除条件を確定するため、中央Repositoryの該当deployment workflow・release packaging実装と、requirementsが参照する互換性検証記録のローカル読取範囲を指定する。
