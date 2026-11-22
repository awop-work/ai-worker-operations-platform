# test-case-audit2-cp-runtime-migration-and-measurement-1-small-2 実行Summary

- Task: test-case-audit2-cp-runtime-migration-and-measurement-1-small-2
- Worker: slot-1
- Attempt: bc0276ce-cda2-4644-80e5-7d7259444ca7
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T03:42:39.742Z

## 実行結果

固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f の17宣言を照合し、15件を判定、2件を未判定とした。読み取り専用で調査し、テストやDB操作は実行していない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD; git status --short: HEADは指定コミットと一致。作業ツリーに変更なし。
- CASE|tests/integration/awop-12-06/git-reconciliation.test.ts|197|残す|他者がRemoteを進めた後のpush拒否をREMOTE_UPDATEDとして待機し再試行を抑止する。誤判定なら競合後の外部操作につながる|tests/integration/awop-12-06/git-reconciliation.test.ts:202,213,223; src/control-server/workflow/finalizer/finalizer-push-pr-result-reconcile.ts:592: 実Gitの拒否とControl側への模擬結果は自動連結されていないが、拒否条件と結果分類の両方を確認している。
- CASE|tests/integration/awop-12-06/git-reconciliation.test.ts|238|残す|検証後のファイル内容・mode・Contract・Impact変更でFinalizer書込みを拒否する。誤許可なら未検証の変更を公開し得る|tests/integration/awop-12-06/git-reconciliation.test.ts:242,253,266,274; requirements/04-workflow.md:230: 実Git treeから算出した内容識別子とControl側ガードを照合する。
- CASE|tests/integration/awop-12-06/git-reconciliation.test.ts|289|残す|push成功後に通知を失うと結果不明のまま再pushせず照合を要求する。再実行は二重操作やRemote状態の誤認を招く|tests/integration/awop-12-06/git-reconciliation.test.ts:294,299,306; src/control-server/workflow/finalizer/finalizer-push-pr-result-reconcile.ts:592,645: Remote観測と再試行禁止の契約を確認するが、実際の再照合処理まで通すテストではない。
- CASE|tests/integration/awop-12-06/git-reconciliation.test.ts|318|削除可|通知喪失後に他者がbaseを進めてもUNKNOWN結果は再pushしない。同じUNKNOWN入力の抑止は289行で検査済みで、このテストは進んだRemoteを製品関数に渡していない|tests/integration/awop-12-06/git-reconciliation.test.ts:299,308,327,333,343; src/control-server/workflow/finalizer/finalizer-push-pr-result-reconcile.ts:592,645: 289行を維持することが前提。Remote更新後の実際の照合経路を検証したことにはならない。
- CASE|tests/integration/awop-12-06/git-reconciliation.test.ts|357|統合後削除可|SquashやCherry-pickではSHAが変わり、Revert後は内容が戻る。誤確認なら未反映の変更を完了扱いにする|requirements/04-workflow.md:230; tests/integration/awop-12-06/git-reconciliation.test.ts:357,390,408,449; tests/unit/awop-09-21-c8-integration-confirmation-runner-result.test.ts:136: 削除前に実Gitで得たSquash・Cherry-pick・Revertそれぞれの内容を確認入力に結び付け、前二者の一致とRevertの拒否を検査する代替が必要。現テストはGit履歴を作るが、確認関数には手組みのSquash証拠だけを渡す。
- CASE|tests/integration/migration-recovery.test.ts|56|統合後削除可|baselineが空でなくなる、forward migrationが欠落する、命名やmigration.sqlが不正になると配備や復旧に影響する|tests/integration/migration-recovery.test.ts:56,63,73; tests/integration/prisma-baseline.test.ts:472,480,494: baselineの空チェックは重複する。削除前にmigrationディレクトリの命名・各SQLの存在と非空・先頭baselineの検査を既存baselineテストへ移す必要がある。
- CASE|tests/integration/migration-recovery.test.ts|84|未判定|migration障害時の判断手順が欠けると誤った復旧操作につながるが、文字列の存在だけでは手順の正確さを判断できない|tests/integration/migration-recovery.test.ts:84; requirements/10-deployment-and-quality.md:134,140: 参照先のdocs/dev/migration-recovery.mdは宣言された読取範囲外。手順の内容と他の検証手段を確認できず、削除可否は保留する。
- CASE|tests/integration/prisma-baseline.test.ts|466|削除可|Prisma schemaが不正ならvalidateが失敗する。同じschemaのgenerateが通常checkの準備で必須実行される|tests/integration/prisma-baseline.test.ts:466; package.json:25,26,51,52; .github/workflows/ci.yml:18,34: 通常checkのgenerateを代替として維持することが前提。独立したvalidateコマンド自体の実行を保証するテストではなくなる。
- CASE|tests/integration/prisma-baseline.test.ts|472|残す|forward migrationと現schemaが乖離すると新規DBとアプリの構造がずれ、永続化や移行が失敗する|tests/integration/prisma-baseline.test.ts:472,496,522,540; package.json:27: 静的SQL再生とschema diffの比較であり、実DB上のmigration成功を証明するものではない。
- CASE|tests/integration/prisma-baseline.test.ts|562|削除可|Client生成が壊れると型検査・ビルドが失敗するが、通常checkが同じgenerateを先に必須実行する|tests/integration/prisma-baseline.test.ts:562; package.json:26,51,52; .github/workflows/ci.yml:34: 条件付きテストより通常checkの生成工程が直接の代替となる。
- CASE|tests/integration/prisma-baseline.test.ts|572|削除可|専用テストDBのresetとmigrationが失敗すればDB検証を開始できない。DB gateは同じ準備を前提にresetを実行する|tests/integration/prisma-baseline.test.ts:572; .github/workflows/ci.yml:48,65,72: PRのcritical database gateとそのresetを維持することが前提。DBテストのskipを成功とみなした判定ではない。
- CASE|tests/integration/prisma-table-definitions.test.ts|216|残す|実DBの移行履歴、表、backup列や制約などが欠落すると永続化・復旧が壊れる。schemaの静的比較だけでは実DBの状態を検出できない|tests/integration/prisma-table-definitions.test.ts:216,230,276,329; tests/integration/prisma-baseline.test.ts:496; requirements/10-deployment-and-quality.md:134: 移行履歴の期待値は26番までの固定リストであり、後続migrationが適用されたDBでは失敗する可能性がある。内容の整理は必要だが、宣言全体の削除根拠にはならない。
- CASE|tests/integration/prisma-table-definitions.test.ts|756|削除可|異なるProjectのRepositoryをRunner bindingに結び付けるとProject境界を侵す。同じ複合外部キー違反を別テストがエラー種別と残存行まで検査する|tests/integration/prisma-table-definitions.test.ts:756; tests/integration/awop-02-02-persistence-contract.test.ts:555,570,602: 代替の実DBテストを維持し、対象環境で実行することが前提。
- CASE|tests/integration/prisma-table-definitions.test.ts|801|削除可|同一Project内でMembershipやRepository識別子が重複すると認可や参照が曖昧になる。同じ重複入力を別の実DBテストが制約エラーまで検査する|tests/integration/prisma-table-definitions.test.ts:801; tests/integration/awop-02-02-persistence-contract.test.ts:515,616: 2つの代替テストを維持し、対象環境で実行することが前提。
- CASE|tests/integration/prisma-table-definitions.test.ts|843|残す|必須ユーザー値の欠落や負の復元世代をDBが受け入れると、不正な識別・世代状態を永続化し得る|tests/integration/prisma-table-definitions.test.ts:843,848,863; prisma/migrations/00000000000001_awop_table_definitions/migration.sql:1242,1262; requirements/10-deployment-and-quality.md:124: 実DBのNOT NULLと非負制約を検査する。アプリ側の型検査だけではDB制約の代替にならない。
- CASE|tests/integration/prisma-table-definitions.test.ts|880|削除可|同じProject versionに基づく二重更新で後続書込みが勝つと更新が失われる。別の実DBテストが同じProjectの競合更新を2接続で実施し勝者1件を確認する|tests/integration/prisma-table-definitions.test.ts:880; tests/integration/prisma-test-db-concurrency.test.ts:213: 並行更新の代替テストを維持し、対象環境で実行することが前提。
- CASE|tests/integration/prisma-table-definitions.test.ts|924|未判定|復元後の旧世代でSessionを作れれば失効境界が破れる。この宣言は製品経路にないINSERT SELECTを自作しており、製品の世代チェックを検証しない|tests/integration/prisma-table-definitions.test.ts:924,955; src/control-server/runner-transport/runner-authentication.ts:677,684,707; tests/unit/awop-07-12-r6-runner-authentication.test.ts:241; requirements/12-acceptance-scenarios.md:227: 製品のSession作成経路について、復元と競合する実DB検証が代替として十分か確認できていない。旧世代拒否とSession未作成を製品経路で確認することが必要。

## Findings

- 報告（未検証）: Gitテストの多くは実Git操作とControl側の純粋関数を同じテストで扱うが、Runnerからの結果配送や実際の再照合まで接続してはいない。
- 報告（未検証）: 通常CIはRUN_DATABASE_INTEGRATION=0である。実DB代替テストの存在だけで、すべてのCI実行で検証されるとは限らない。
- 報告（未検証）: 復旧計測の完了条件にはMigration確認、再認証、ローカルとRemoteの照合が含まれるが、対象宣言はRTO測定自体を検証しない。requirements/10-deployment-and-quality.md:136

## Follow-up

- migration-recovery.test.ts:84の判定には、読取範囲にdocs/dev/migration-recovery.mdを追加し、実際の復旧手順と代替検証を確認する必要がある。
- prisma-table-definitions.test.ts:924の判定には、旧世代Session作成を製品経路と実DBで検査する既存ケース、またはその代替の確認が必要。
