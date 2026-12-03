# migration-oracles-oo-01 実行Summary

- Task: migration-oracles-oo-01
- Worker: slot-1
- Attempt: 5d24e806-96dc-4a36-8a39-33419f3dfad3
- Outcome: partial
- Execution Repository: spec
- Updated At: 2026-11-30T14:54:14.954Z

## 実行結果

旧テストの49宣言を確認した。配布版の通常入口とRust試験・共有fixtureを各期待値に照合する調査は完了していないため、同等性や欠落は判定していない。指定されたread_scopeはspecリポジトリ内に限られ、RunnerとControl Planeの実装・試験は対象外だった。

## 変更Path

- なし

## 検証

- git rev-parse --verify c4d13d8b^{commit}; git rev-parse --verify 5745daea^{commit}: 両コミットをspecリポジトリで確認した。
- git show c4d13d8b:<旧テスト>、git ls-treeおよびgit grep 5745daea: 旧宣言と一部の配布入口を読み取りで確認した。Rust試験と共有fixtureの網羅的探索は未実施。

## Findings

- 報告（未検証）: ID=4459 | 挙動=未確定 | 試験=未確定 | 旧=scripts/acceptance/runner-self-revocation.test.ts:335 はloopbackのawop_testのみ許可し、外部hostとawop_prodを拒否 | 新=配布版の対応未確認 | 検査=旧assertは同:336-338、Rust側未探索
- 報告（未検証）: ID=4461 | 挙動=未確定 | 試験=未確定 | 旧=scripts/acceptance/runner-self-revocation.test.ts:342 は実handlerの失効、関連状態と認証の無効化、他Runnerと保持対象の隔離、ローカル削除を確認 | 新=Runner・Control Planeの通常入口は対象scope外で未確認 | 検査=旧assertは同:345-359、Rust側未探索
- 報告（未検証）: ID=4458 | 挙動=未確定 | 試験=未確定 | 旧=scripts/acceptance/runner-self-revocation.test.ts:364 は通信失敗時にpending登録・credential・実行ファイルを保持し再試行で失効 | 新=Runner・Control Planeの通常入口は対象scope外で未確認 | 検査=旧assertは同:367-374、Rust側未探索
- 報告（未検証）: ID=4460 | 挙動=未確定 | 試験=未確定 | 旧=scripts/acceptance/runner-self-revocation.test.ts:379 は応答喪失とcredential削除失敗後の安全な再試行と他Runnerの隔離 | 新=Runner・Control Planeの通常入口は対象scope外で未確認 | 検査=旧assertは同:382-391、Rust側未探索
- 報告（未検証）: ID=4463 | 挙動=未確定 | 試験=未確定 | 旧=scripts/deployment/awop-runtime.test.ts:12 は同梱Nodeを優先し、不完全な同梱runtimeは失敗、旧releaseはhost Nodeに戻る | 新=5745daea:deployment/staging/systemd/awop-control-plane.service:21 はRust binaryを優先し、旧Node入口も保持。全環境・対象は未照合 | 検査=旧assertは同:35-43、配布版試験未探索
- 報告（未検証）: ID=4483 | 挙動=未確定 | 試験=未確定 | 旧=scripts/deployment/clean-deploy.test.ts:846 は古いhostで転送Nodeをpreflightに使用 | 新=5745daea:.github/workflows/deploy-staging.yml:120 はControl PlaneをRust、WebをNodeに分岐 | 検査=旧assertは同:849-851、配布版試験未探索
- 報告（未検証）: ID=4480 | 挙動=未確定 | 試験=未確定 | 旧=clean-deploy.test.ts:854 は変更されたruntimeを実行前にchecksum拒否しsudoしない | 新=配布版の該当分岐未照合 | 検査=旧assertは同:857-859、配布版試験未探索
- 報告（未検証）: ID=4476 | 挙動=未確定 | 試験=未確定 | 旧=clean-deploy.test.ts:862 は古いhostで同梱Nodeとnpmを使用しruntimeを配置 | 新=5745daea:.github/workflows/deploy-staging.yml:120 は対象ごとにRustとNodeを分岐 | 検査=旧assertは同:865-869、配布版試験未探索
- 報告（未検証）: ID=4485 | 挙動=未確定 | 試験=未確定 | 旧=clean-deploy.test.ts:872 はarchiveと異なるruntimeを切替前に拒否 | 新=配布版の該当分岐未照合 | 検査=旧assertは同:876-878、配布版試験未探索
- 報告（未検証）: ID=4479 | 挙動=未確定 | 試験=未確定 | 旧=clean-deploy.test.ts:881 はpreflightに.nvmrcのversionを渡す | 新=配布版の対象別経路未照合 | 検査=旧assertは同:885-886、配布版試験未探索
- 報告（未検証）: ID=4481 | 挙動=未確定 | 試験=未確定 | 旧=clean-deploy.test.ts:889 はlocal Node version不一致をSSH前に拒否 | 新=配布版の対象別経路未照合 | 検査=旧assertは同:893-895、配布版試験未探索
- 報告（未検証）: ID=4482 | 挙動=未確定 | 試験=未確定 | 旧=clean-deploy.test.ts:898 は危険な.nvmrcをSSH前に拒否 | 新=配布版の対象別経路未照合 | 検査=旧assertは同:902-904、配布版試験未探索
- 報告（未検証）: ID=4487 | 挙動=未確定 | 試験=未確定 | 旧=clean-deploy.test.ts:907 はremote preflightが危険なNode versionを拒否 | 新=配布版の対象別経路未照合 | 検査=旧assertは同:910-911、配布版試験未探索
- 報告（未検証）: ID=4473 | 挙動=未確定 | 試験=未確定 | 旧=clean-deploy.test.ts:914 はdeploy wrapperが.nvmrc versionをremote scriptに渡す | 新=配布版の対象別経路未照合 | 検査=旧assertは同:917-919、配布版試験未探索
- 報告（未検証）: ID=4474 | 挙動=未確定 | 試験=未確定 | 旧=clean-deploy.test.ts:922 はlocal Node不一致をSSH前に拒否 | 新=配布版の対象別経路未照合 | 検査=旧assertは同:925-927、配布版試験未探索
- 報告（未検証）: ID=4475 | 挙動=未確定 | 試験=未確定 | 旧=clean-deploy.test.ts:930 は危険な.nvmrcをdeployのSSH前に拒否 | 新=配布版の対象別経路未照合 | 検査=旧assertは同:933-935、配布版試験未探索
- 報告（未検証）: ID=4472 | 挙動=未確定 | 試験=未確定 | 旧=clean-deploy.test.ts:938 は指定Node version不一致をhost変更前に拒否 | 新=配布版の対象別経路未照合 | 検査=旧assertは同:941-943、配布版試験未探索
- 報告（未検証）: ID=4486 | 挙動=未確定 | 試験=未確定 | 旧=clean-deploy.test.ts:946 は危険なNode versionをhost操作前に拒否 | 新=配布版の対象別経路未照合 | 検査=旧assertは同:949-951、配布版試験未探索
- 報告（未検証）: ID=4477 | 挙動=未確定 | 試験=未確定 | 旧=clean-deploy.test.ts:954 は親にアクセスできない場合の失敗retryで成功記録のbytesを保持し、失敗attemptを記録 | 新=配布版の記録処理未照合 | 検査=旧assertは同:963-971、配布版試験未探索
- 報告（未検証）: ID=4484 | 挙動=未確定 | 試験=未確定 | 旧=clean-deploy.test.ts:975 は既存記録のread・parse・privilege失敗時にstable bytesを保持 | 新=配布版の記録処理未照合 | 検査=旧assertは同:983-988、配布版試験未探索
- 報告（未検証）: ID=4478 | 挙動=未確定 | 試験=未確定 | 旧=clean-deploy.test.ts:992 はpreflightとdeployのMigration切替説明が一致し、applyが切替前 | 新=配布版のMigration経路未照合 | 検査=旧assertは同:1000-1004、配布版試験未探索
- 報告（未検証）: ID=4471 | 挙動=未確定 | 試験=未確定 | 旧=clean-deploy.test.ts:1009 はmkdirまたはscp失敗時にcleanupを試行し、他データを保持、cleanup成否とSSH設定を確認 | 新=配布版の転送経路未照合 | 検査=旧assertは同:1036-1048、配布版試験未探索
- 報告（未検証）: ID=4469 | 挙動=未確定 | 試験=未確定 | 旧=clean-deploy.test.ts:1055 は親にアクセスできなくてもsudo経由で一致するpreflight記録を読みdeploy成功 | 新=配布版の記録読取未照合 | 検査=旧assertは同:1059-1062、配布版試験未探索
- 報告（未検証）: ID=4490 | 挙動=未確定 | 試験=未確定 | 旧=clean-deploy.test.ts:1065 は新規Stagingで設定確認から配置、切替、restart、local・public health、成功記録の順序とstageを確認 | 新=配布版のdeploy経路未照合 | 検査=旧assertは同:1069-1099、配布版試験未探索
- 報告（未検証）: ID=4495 | 挙動=未確定 | 試験=未確定 | 旧=clean-deploy.test.ts:1102 は既存releaseがあるStagingでも切替、restart、両healthと成功記録 | 新=配布版のdeploy経路未照合 | 検査=旧assertは同:1108-1112、配布版試験未探索
- 報告（未検証）: ID=4499 | 挙動=未確定 | 試験=未確定 | 旧=clean-deploy.test.ts:1115 は同一artifactのretryで検証済releaseを削除・再展開せず再利用 | 新=配布版のretry経路未照合 | 検査=旧assertは同:1124-1131、配布版試験未探索
- 報告（未検証）: ID=4508 | 挙動=未確定 | 試験=未確定 | 旧=clean-deploy.test.ts:1134 は同じcommitでも異なるartifact digestならrelease IDが異なり両方deploy可能 | 新=配布版のidentity処理未照合 | 検査=旧assertは同:1141-1148、配布版試験未探索
- 報告（未検証）: ID=4497 | 挙動=未確定 | 試験=未確定 | 旧=clean-deploy.test.ts:1151 は内容変更済releaseをactive・inactiveとも保持して切替前に拒否し失敗attemptを記録 | 新=配布版のrelease検証未照合 | 検査=旧assertは同:1163-1181、配布版試験未探索
- 報告（未検証）: ID=4498 | 挙動=未確定 | 試験=未確定 | 旧=clean-deploy.test.ts:1184 は余分なファイルを含むreleaseを保持し切替前に拒否 | 新=配布版のtree検証未照合 | 検査=旧assertは同:1196-1201、配布版試験未探索
- 報告（未検証）: ID=4496 | 挙動=未確定 | 試験=未確定 | 旧=clean-deploy.test.ts:1204 はsymlink先変更を検出しreleaseを保持して切替前に拒否 | 新=配布版のtree検証未照合 | 検査=旧assertは同:1218-1223、配布版試験未探索
- 報告（未検証）: ID=4503 | 挙動=未確定 | 試験=未確定 | 旧=clean-deploy.test.ts:1226 は設定不足時に展開・切替・restart・health前に失敗を記録 | 新=配布版の設定検証未照合 | 検査=旧assertは同:1230-1236、配布版試験未探索
- 報告（未検証）: ID=4467 | 挙動=未確定 | 試験=未確定 | 旧=clean-deploy.test.ts:1244 はControl Plane preflightで不足したSafety Worker設定を特定しconfiguration失敗を記録 | 新=配布版の設定検証未照合 | 検査=旧assertは同:1253-1259、配布版試験未探索
- 報告（未検証）: ID=4494 | 挙動=未確定 | 試験=未確定 | 旧=clean-deploy.test.ts:1262 はDB secret不足時にmigrationと切替を阻止し失敗・互換性状態を記録 | 新=配布版の設定検証未照合 | 検査=旧assertは同:1267-1277、配布版試験未探索
- 報告（未検証）: ID=4488 | 挙動=未確定 | 試験=未確定 | 旧=clean-deploy.test.ts:1285 はlocal health失敗を記録し成功記録を作らずservice停止、rollbackをskip | 新=配布版の障害処理未照合 | 検査=旧assertは同:1290-1297、配布版試験未探索
- 報告（未検証）: ID=4489 | 挙動=未確定 | 試験=未確定 | 旧=clean-deploy.test.ts:1300 はhealth失敗時に記録済みの以前のWeb releaseのみ復元し回復healthを監査 | 新=配布版のrollback処理未照合 | 検査=旧assertは同:1307-1313、配布版試験未探索
- 報告（未検証）: ID=4491 | 挙動=未確定 | 試験=未確定 | 旧=clean-deploy.test.ts:1316 は失敗時に以前のreleaseと同梱runtimeを復元 | 新=配布版の対象別rollback未照合 | 検査=旧assertは同:1327-1331、配布版試験未探索
- 報告（未検証）: ID=4500 | 挙動=未確定 | 試験=未確定 | 旧=clean-deploy.test.ts:1334 は起動失敗時に検証済み旧releaseを復元しhealth成功を記録 | 新=配布版のrollback処理未照合 | 検査=旧assertは同:1341-1345、配布版試験未探索
- 報告（未検証）: ID=4464 | 挙動=未確定 | 試験=未確定 | 旧=clean-deploy.test.ts:1348 はControl Plane health失敗時にschema互換性確認後のみrollbackしmigration reset・resolveを行わない | 新=配布版のrollback処理未照合 | 検査=旧assertは同:1355-1361、配布版試験未探索
- 報告（未検証）: ID=4465 | 挙動=未確定 | 試験=未確定 | 旧=clean-deploy.test.ts:1364 はpending migration時のhealth失敗でrollbackせずservice停止 | 新=配布版のrollback処理未照合 | 検査=旧assertは同:1371-1378、配布版試験未探索
- 報告（未検証）: ID=4501 | 挙動=未確定 | 試験=未確定 | 旧=clean-deploy.test.ts:1381 は旧schemaの互換性を確認できなければ自動rollbackせずservice停止 | 新=配布版のrollback処理未照合 | 検査=旧assertは同:1393-1399、配布版試験未探索
- 報告（未検証）: ID=4466 | 挙動=未確定 | 試験=未確定 | 旧=clean-deploy.test.ts:1402 はforward migration前の旧service停止、適用、切替、local health、再検査、public healthの順序と記録 | 新=配布版のMigration経路未照合 | 検査=旧assertは同:1433-1460、配布版試験未探索
- 報告（未検証）: ID=4492 | 挙動=未確定 | 試験=未確定 | 旧=clean-deploy.test.ts:1463 はforward migration失敗時に切替前で停止し部分適用状態をunknownとして記録 | 新=配布版のMigration障害処理未照合 | 検査=旧assertは同:1481-1495、配布版試験未探索
- 報告（未検証）: ID=4502 | 挙動=未確定 | 試験=未確定 | 旧=clean-deploy.test.ts:1498 は旧Control Plane停止失敗時にMigration・切替を行わず失敗状態を記録 | 新=配布版のMigration障害処理未照合 | 検査=旧assertは同:1507-1519、配布版試験未探索
- 報告（未検証）: ID=4493 | 挙動=未確定 | 試験=未確定 | 旧=clean-deploy.test.ts:1522 はMigration後の再検査失敗を記録しservice停止、migration-state-unknownでrollback抑止 | 新=配布版のMigration障害処理未照合 | 検査=旧assertは同:1528-1539、配布版試験未探索
- 報告（未検証）: ID=4507 | 挙動=未確定 | 試験=未確定 | 旧=clean-deploy.test.ts:1542 は成功記録をpreflightと失敗retryで保持し、古いpreflightでのdeployを拒否 | 新=配布版の記録・retry処理未照合 | 検査=旧assertは同:1549-1570、配布版試験未探索
- 報告（未検証）: ID=4506 | 挙動=未確定 | 試験=未確定 | 旧=clean-deploy.test.ts:1573 は読めないGitHub OAuth設定をBuild前に拒否しconfiguration失敗を記録 | 新=配布版の設定検証未照合 | 検査=旧assertは同:1579-1583、配布版試験未探索
- 報告（未検証）: ID=4505 | 挙動=未確定 | 試験=未確定 | 旧=clean-deploy.test.ts:1586 は設定preflight失敗時にBuildと公開切替を阻止し以前のrelease IDを記録 | 新=配布版のworkflow順序と失敗処理未照合 | 検査=旧assertは同:1590-1592、1623-1629、配布版試験未探索
- 報告（未検証）: ID=4504 | 挙動=未確定 | 試験=未確定 | 旧=clean-deploy.test.ts:1632 はMigration status不一致時にBuildと公開切替を阻止し失敗stageを記録 | 新=配布版のworkflow順序とMigration検査未照合 | 検査=旧assertは同:1635-1638、1671-1677、配布版試験未探索
- 報告（未検証）: ID=4468 | 挙動=未確定 | 試験=未確定 | 旧=clean-deploy.test.ts:1680 はPrisma modelファイルの変更・削除でschema checksumが変化 | 新=配布版のschema checksum対象未照合 | 検査=旧assertは同:1685-1699、配布版試験未探索

## Follow-up

- RunnerとControl Planeの実装・試験・共有fixtureを含むread_scopeを明示し、各通常入口と既存試験を照合する。
- spec内の5745daeaのdeployment scripts、workflow、Rust toolingおよびその試験を各IDの期待値に沿って残りまで調査する。
