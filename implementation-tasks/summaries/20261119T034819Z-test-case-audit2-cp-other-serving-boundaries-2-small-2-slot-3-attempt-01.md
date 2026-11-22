# test-case-audit2-cp-other-serving-boundaries-2-small-2 実行Summary

- Task: test-case-audit2-cp-other-serving-boundaries-2-small-2
- Worker: slot-3
- Attempt: 20f7fc28-038a-4eaf-b80c-75b71313221a
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T03:48:19.981Z

## 実行結果

固定HEAD e093d39b45979b5e05303a6bb7f6600b8e4b0c6fで指定23宣言を調査した。20宣言は残す、3宣言は削除判断に必要な現行利用または代替検証の証拠が不足している。ファイル変更やテスト実行は行っていない。

## 変更Path

- なし

## 検証

- CASE|tests/unit/project-repository.test.ts|342|残す|Project作成時に作成者のAdmin Membershipと監査が同じTransactionで作られなければ、作成者が管理できない、または監査が欠落する。Repository付き部分は現行Productionでは別の所有権登録経路を通るため、このテストだけでその経路を証明できない|src/auth/server-bootstrap.ts:1731、src/control-server/persistence/project-repository.ts:768、src/control-server/persistence/project-repository.ts:833、requirements/02-project-access.md:77: 静的照合
- CASE|tests/unit/project-repository.test.ts|388|残す|認証済みSessionのbigint Restore GenerationをProject作成と監査に渡す現行入力が拒否されるとProjectを作れない|src/auth/server-bootstrap.ts:1731、src/control-server/persistence/project-repository.ts:782、tests/unit/project-repository.test.ts:388: 静的照合
- CASE|tests/unit/project-repository.test.ts|404|残す|現行のProject作成入口はRepositoryを指定しない。必須扱いに変わると通常のProject作成が失敗する|src/auth/server-bootstrap.ts:1731、src/control-server/persistence/project-repository.ts:839、tests/unit/project-repository.test.ts:404: 静的照合
- CASE|tests/unit/project-repository.test.ts|429|残す|同一ユーザーが複数Projectを作るとき、MembershipやRepositoryのProject対応が混線すると権限・データ分離に影響する|tests/unit/project-repository.test.ts:429、src/control-server/persistence/project-repository.ts:785、requirements/02-project-access.md:113: 静的照合
- CASE|tests/unit/project-repository.test.ts|458|未判定|各書込み失敗時の全体Rollbackは重要だが、Repository付きのfake経路は現行Productionの所有権登録経路と異なる。削除判断にはProduction構成のProject・Membership・所有権登録各失敗と監査の実DB Rollbackを検査する代替の確認が必要|tests/unit/project-repository.test.ts:458、src/control-server/persistence/project-repository.ts:768、src/control-server/persistence/project-repository.ts:844: 代替の対応範囲が未確認
- CASE|tests/unit/project-repository.test.ts|471|残す|Membership監査のappend失敗時にProject等が残ると監査のない権限付与が成立する。fake Transactionによる確認であり実DBのRollback証明ではない|tests/unit/project-repository.test.ts:471、src/control-server/persistence/project-repository.ts:768、src/control-server/persistence/project-repository.ts:833: 静的照合
- CASE|tests/unit/project-repository.test.ts|484|残す|復旧後の古い世代や未発行Project Contextを受け入れると、失効済み操作や信頼境界を越えた作成が可能になる。文字列やactorの異常値検査も含む|tests/unit/project-repository.test.ts:484、src/control-server/persistence/project-repository.ts:761、src/control-server/persistence/project-repository.ts:782、requirements/10-deployment-and-quality.md:134: 静的照合
- CASE|tests/unit/project-repository.test.ts|537|未判定|返却値の凍結とDateのコピーを検査するが、現行呼出元で返却値の変更がどの故障につながるか、また代替があるかを特定できていない。現行利用側と共有参照の有無の追加確認が必要|tests/unit/project-repository.test.ts:537、src/auth/server-bootstrap.ts:1731、src/control-server/persistence/project-repository.ts:761: 現実的な故障と代替が未確認
- CASE|tests/unit/repository-runner-binding.test.ts|552|残す|Ownerが同一ProjectのRepositoryとRunnerを許可した後の状態とRead Snapshotが欠けると、許可済みRepositoryの利用判断が壊れる|tests/unit/repository-runner-binding.test.ts:552、src/control-server/persistence/repository-runner-binding.ts:626、src/control-server/analysis/automatic-initial-analysis.ts:98、requirements/03-request-contract.md:86: 静的照合
- CASE|tests/unit/repository-runner-binding.test.ts|579|残す|許可・失効・再許可と古いVersionの拒否が壊れると、古い操作で新しい許可を失効させ得る。実DBテストは失効とstale拒否を含むが、再許可後の状態を同等に検査する代替は確認していない|tests/unit/repository-runner-binding.test.ts:579、src/control-server/persistence/repository-runner-binding.ts:731、src/control-server/persistence/repository-runner-binding.ts:790、tests/integration/awop-09-19-c33-d0-repository-runner-binding.test.ts:414: 静的照合
- CASE|tests/unit/repository-runner-binding.test.ts|625|残す|別ユーザー・別Project・無効化済み親の許可や失効を受け入れると、Owner境界やProject分離を破る。各条件と副作用なしを検査している|tests/unit/repository-runner-binding.test.ts:625、src/control-server/persistence/repository-runner-binding.ts:647、requirements/02-project-access.md:115: 静的照合
- CASE|tests/unit/repository-runner-binding.test.ts|700|残す|失効Runnerを再確認せず許可する、または別OwnerのReadでBindingを見せると、失効境界または情報分離が壊れる|tests/unit/repository-runner-binding.test.ts:700、src/control-server/persistence/repository-runner-binding.ts:626、requirements/02-project-access.md:117: 静的照合
- CASE|tests/unit/repository-runner-binding.test.ts|722|残す|非有限・負数・小数のVersion、不正識別子、余分な入力を受け入れると不正なBinding操作や入力境界の回帰を見逃す。型のない実行時入力を検査する|tests/unit/repository-runner-binding.test.ts:722、src/control-server/persistence/repository-runner-binding.ts:641、src/control-server/authorization/project-scope-runner.ts:557: 静的照合
- CASE|tests/unit/repository-runner-binding.test.ts|757|未判定|更新後例外で元の状態に戻ることをfake Transactionで検査するが、fake自体のRollbackと実DBの保証を区別する必要がある。削除には実DBで更新後失敗を注入し状態とVersionの不変、および返却エラーを検査する代替の確認が必要|tests/unit/repository-runner-binding.test.ts:757、src/control-server/persistence/repository-runner-binding.ts:795、tests/integration/awop-09-19-c33-d0-repository-runner-binding.test.ts:277: 実DBの対応する失敗注入が未確認
- CASE|tests/unit/repository-runner-binding.test.ts|774|残す|Device Owner設定でRunner不存在・別Owner・失効やRepository不存在・無効化を拒否しなければ、不正対象のBindingを作成し得る。通常のauthorizeとは別の製品経路である|tests/unit/repository-runner-binding.test.ts:774、src/control-server/runner-transport/runner-repository-setup.ts:119、src/control-server/persistence/repository-runner-binding.ts:857: 静的照合
- CASE|tests/unit/request-repository.test.ts|373|残す|Requestの状態とactorの組合せが変わると、Requester以外の承認や承認後の撤回などを許す可能性がある。Repositoryテストはこの宣言で検査する全組合せを個別に代替しない|tests/unit/request-repository.test.ts:373、src/control-server/request/request-state.ts:71、src/control-server/persistence/request-repository.ts:384、requirements/03-request-contract.md:187: 静的照合
- CASE|tests/unit/request-repository.test.ts|432|残す|Requestの初期所有者・状態・Projectスコープが誤ると、依頼の所有や他Projectからの参照が壊れる|tests/unit/request-repository.test.ts:432、src/control-server/persistence/request-repository.ts:468、src/control-server/request/request-api.ts:518、requirements/02-project-access.md:113: 静的照合
- CASE|tests/unit/request-repository.test.ts|474|残す|SupervisorとRequesterの正しい遷移やVersion更新が壊れると仕様作成・承認フローが進まない、または許されないactorの遷移が成立する|tests/unit/request-repository.test.ts:474、src/control-server/persistence/request-repository.ts:384、requirements/03-request-contract.md:5: 静的照合
- CASE|tests/unit/request-repository.test.ts|536|残す|古いまたは未来のVersionで遷移を受け入れると、並行操作が状態を上書きする。このテストは拒否後の行不変も確認する|tests/unit/request-repository.test.ts:536、src/control-server/persistence/request-repository.ts:381、src/control-server/persistence/request-repository.ts:420、requirements/02-project-access.md:89: 静的照合
- CASE|tests/unit/request-repository.test.ts|571|残す|撤回を保存上の元状態と撤回日時の組合せで表現し、再遷移を拒否しなければ撤回済みRequestが復活し得る。実DBテストの存在だけでは通常CIで同じ検査が実行されるとは限らない|tests/unit/request-repository.test.ts:571、src/control-server/persistence/request-repository.ts:411、src/control-server/persistence/request-repository.ts:439、tests/integration/awop-03-01-request-persistence.test.ts:402: 静的照合
- CASE|tests/unit/request-repository.test.ts|612|残す|承認済みRequestの撤回が通ると承認済みContractに後続する処理との整合が壊れる。状態関数の検査とは別にRepository経由で保存が変わらないことを確認する|tests/unit/request-repository.test.ts:612、tests/unit/request-repository.test.ts:373、src/control-server/request/request-api.ts:782、src/control-server/persistence/request-repository.ts:538: 静的照合
- CASE|tests/unit/request-repository.test.ts|660|残す|会話一覧のProject・Request条件や順序が欠落すると他Projectの非公開会話の露出や会話順序の破損が起きる|tests/unit/request-repository.test.ts:660、src/control-server/persistence/request-repository.ts:575、requirements/03-request-contract.md:130、requirements/02-project-access.md:117: 静的照合
- CASE|tests/unit/request-repository.test.ts|725|残す|未発行Project Context、未知actor、不正メッセージを受け入れるとスコープ境界や状態遷移・会話保存が壊れる。正規遷移検査だけでは異常入力の拒否を代替しない|tests/unit/request-repository.test.ts:725、src/control-server/persistence/request-repository-input.ts:89、src/control-server/persistence/request-repository.ts:545、tests/unit/request-repository.test.ts:474: 静的照合

## Findings

- 報告（未検証）: Project作成の通常Production入口はRepositoryを渡さず、Repository付き作成は所有権登録が構成される場合に別経路を通る。Projectテストのfake Repository作成だけでProduction経路全体を証明することはできない。
- 報告（未検証）: 通常CIのcheckはRUN_DATABASE_INTEGRATION=0で実行される。Repository Runner Bindingの実DBテストはRUN_DATABASE_INTEGRATION=1と専用TEST_DATABASE_URLを要するため、その存在だけで通常CIのUnit Testの代替とは判断できない。.github/workflows/ci.yml:35、tests/integration/awop-09-19-c33-d0-repository-runner-binding.test.ts:277
- 報告（未検証）: 本調査は静的照合であり、隔離環境を準備していないためテストやDB操作は実行していない。

## Follow-up

- 未判定の3宣言について、Project作成のProduction構成での失敗注入、Binding更新後の実DB Rollback、Project返却値の現行利用と共有参照を確認する。
