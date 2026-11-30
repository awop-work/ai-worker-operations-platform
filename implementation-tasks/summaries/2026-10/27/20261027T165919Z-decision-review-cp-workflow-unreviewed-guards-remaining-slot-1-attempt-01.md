# decision-review-cp-workflow-unreviewed-guards-remaining 実行Summary

- Task: decision-review-cp-workflow-unreviewed-guards-remaining
- Worker: slot-1
- Attempt: df00d09d-c20c-4b40-95c5-006cff61d8f8
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-10-27T16:59:19.916Z

## 実行結果

4ファイルの指定ハッシュはすべて一致した。主要な判断については、Task Stateのresume条件とCancel cleanupの観測値解釈・表示状態の混在をFIX、指定されたrecoveryの3箇所とActive Controllerの局所ガードをKEEPと判定した。正式Ticket・ADR、範囲外の利用側と完全な差分の確認が不足するため、レビュー全体の完了・受入れは判定できない。

## 変更Path

- なし

## 検証

- shasum -a 256 対象4ファイル: 指定された4つのハッシュprefixと一致。
- git diff -- 対象4ファイル: 差分を読み取り専用で確認したが、出力が切り詰められた。Gitは一時キャッシュを作成できない警告を出した。
- 対象ソース、関連要件、指定スキル、関連unit/integration testの読み取り: 実行結果の確認ではなく静的調査。契約に従いテスト、ビルド、DB、ネットワークは実行していない。

## Findings

- 報告（未検証）: task-state-transition.ts: SHA-256 dabc1012cb6c66245c4c87ec5d6f82a8ad9cc4a53d773bf1a8ffbfb0f9e4b6e6。611行のresume判定はFIX。WAITING→IN_PROGRESSという状態遷移と、現在・新規Executionの一致、以前のExecutionとの差異という別のidentity規則が一つのOR列にある。572–610行にはresumable、担当者、基本遷移の検証もあるため、resume固有の状態条件とExecution identityの不変条件をそれぞれ明示し、呼出順を維持する局所修正が妥当。単に条件全体を一つの名前付き関数に移すだけでは不十分。
- 報告（未検証）: Task Stateの修正では、waitingInfoの形→resumable→assignee／previous／actor→担当者一致→基本入力のdescriptor取得と基本遷移検証→resume固有条件という失敗優先順位を保持する。own data descriptorのみを読み、accessorを呼ばない現在の入口動作、基本検証のversion・Execution conflict優先、同一actor、異なるprevious Execution、戻り値を維持する。直接テストは公開validator経由で有効・各不一致・複数同時不正とgetter／descriptorの評価順を確認し、既存tests/unit/awop-04-task-state-repository-guards.test.ts:40、:82の無書込み・担当者検証を再利用する。Repositoryの認可、現行generation再確認、条件付き更新とtransaction順序は変更対象に含めない。実DBでの更新・競合は未検証。
- 報告（未検証）: task-state-transition.ts:461–490の基本遷移はKEEP。version、Execution、WAITINGからの新規Execution要件、display／process遷移の順に既に分離され、同時失敗時の優先順位が明確。状態表とガードを形式的に分割する利益は確認できない。
- 報告（未検証）: active-controller.ts: SHA-256 52f9dfe165890f2d3e5e0b65050f274ba24b568522ba9e5324423f5d6d780064。98–145行はKEEP。operationとtransaction runnerの入力検証、Serializable transaction内のadvisory lock取得、lock失敗の分類、成功後のoperation実行は一つの排他境界に対応する。差分のclosure化はrun／runExclusiveを持つが、利用側や動的参照は調査範囲外のため、削除されたconstructorやaliasの互換性・不要コードは未確定。既存tests/integration/awop-04-02-D0-active-controller-execution.test.ts:25はDB排他を対象にするが、実行していない。
- 報告（未検証）: controller-restart-reconciliation.ts: SHA-256 17c8e2dd8d41d01ee85d9968b8c320146e0461024bfdc23a447e6021a66b2998。357行はKEEP。複数のidentity、generation、attempt、statusを検証しているが、この箇所は単一の未完了Execution rowを型付きtargetに投影する境界であり、全不正値は同じnullに収束する。業務上のidentity一致や現行generationとの比較ではないため、個別のpolicy判定に見せる抽出は利益が薄い。terminal判定、alias優先、readによるgetterの呼出しと例外吸収、selectでの重複読取り、sort／重複キーの挙動は変更時に保持する。
- 報告（未検証）: controller-restart-reconciliation.ts:462行はKEEP。reservation fenceのID配列、status、許可flagを検査する一つの境界検証で、483行以降のCOMPLETE／許可／pending空の判断とは分かれている。583行もKEEP。外部書込み許可をCOMPLETE、明示許可、pending集合の空または欠落から一度に判断する一つのfence invariantであり、独立した認可やgeneration照合ではない。欠落配列を許す現在の挙動の妥当性は正式Ticket未確認のため仕様適合とは断定しない。
- 報告（未検証）: controller-restart-reconciliation.ts:664–886のlifecycleはFIX候補。Executionの照合進捗、reservation fenceの外部snapshot、startup／retry状態と副作用がclosure内で交互に更新され、特に再試行時に何が済んだかを複数箇所で追う必要がある。Execution照合進捗の判断とreservation fenceの取得・解釈をそれぞれ明確にし、既存orchestratorが順番に適用する最小範囲を提案する。親子reservation policyを変更しない。これは保守性上の提案であり、現在の実行不具合を確認したものではない。
- 報告（未検証）: recoveryの修正時は、startupのreset→scan→generation検証→target選択→reservation開始、Executionの順次照合と成功分だけの記録、失敗後の未完了分のみ再試行、reservation照合、最終fence再読取の順序を維持する。start／reconcileAll各in-flight共有、portのreceiver、getter・aliasの優先と読取り回数、例外分類、現行generation値、失敗時のfence閉鎖も保持する。直接テストは既存tests/unit/awop-04-02-D2-worker-launch-restart-reconcile.test.ts:365とtests/unit/awop-04-03-r7-reserved-reconciliation.test.ts:584、:609を基に、複数targetの途中失敗後の再試行順と重複実行抑止、getter／例外、reservation未完了を観測する。不足する場合に限り追加し、DB scanのlock・transactionはtests/integration/awop-04-02-D2-worker-launch-restart-reconcile.test.ts:130で確認する。
- 報告（未検証）: dashboard-cancel-cleanup-read.ts: SHA-256 26fc66a1cac74175ee50e511c89933b3784b70843a66c89f700c25bad32bea26。491行自体はKEEP。直前で取り出した一つのcleanup observationの各値の妥当性をまとめ、同じinvalid candidateへ収束させる境界検証である。ただし382–582行全体はFIX。alias／descriptor読取り、値の検証、矛盾の判断、理由・失敗段階の推定、完了確認が混在する。入力境界でcanonicalな観測値を得た後、矛盾検査と推定結果を決めるまとまった判断に分ける。491行のOR列を単に別名に包むだけでは不十分。
- 報告（未検証）: dashboard-cancel-cleanup-read.ts:678–778の表示決定もFIX。失敗回数上限、cleanup完了確認、Task状態、Runner状態と理由・表示上のRunner状態が多段条件に散る。terminal failure→AVAILABLE→CANCELING→PAUSEDの優先順位を一つの表示判断としてまとめ、その結果から理由・表示値を導く。権限判断や永続状態の更新を新設しない。
- 報告（未検証）: Cancel修正では、own descriptorを読む際にgetterを呼ばないこと、最初に存在するaliasの優先とalias不一致のfail-closed、無効な最新観測が古い成功を上書きする順序、失敗4回の理由と操作、全4段階確認・明示許可・CANCELED・Runner AVAILABLEが揃うまでAVAILABLEを表示しないことを保持する。直接テストはtests/unit/awop-09-03-c0-i3-operation-cancel-cleanup-read.test.ts:224、:251、:264、:349、:379、:498を再利用し、descriptor／alias競合と最新invalid対過去成功の不足ケースを追加または更新する。認可・project binding、stale結果とdurable再読取は同unit test:642、:716、:738およびtests/integration/awop-09-03-c0-i3-operation-cancel-cleanup-read.test.ts:410、:511の境界を維持する。
- 報告（未検証）: 根拠となる要件はrequirements/05-local-runner.md:102、:119、requirements/07-conflict-and-gates.md:323、:352–358、requirements/09-interface-and-artifacts.md:62–64、requirements/12-acceptance-scenarios.md:314–316。これらはCancel後の再開拒否、権限、整理完了前の停止、再起動・復元後の照合を要求する。4つのerror factoryは契約どおり今回の判定から除外した。
- 報告（未検証）: ファイル規模だけを根拠に分割は提案しない。上記FIXは独立した判断の整理を目的とし、クラスやforwarding fileを要求しない。変更で役割を失う旧経路の完全な確認は、差分の切り詰めと範囲外consumerの未確認により未了。

## Follow-up

- 正式Ticket・確定ADRと、変更されたconstructor／aliasの利用側・公開契約を、許可された範囲で確認する。
- 切り詰めのない4ファイル全体の差分を確認し、提案した直接テストの既存カバレッジと必須DBテストの実行条件を照合する。実装修正や受入れは別作業として扱う。
