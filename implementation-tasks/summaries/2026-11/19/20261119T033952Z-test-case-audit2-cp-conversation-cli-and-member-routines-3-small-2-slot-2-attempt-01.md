# test-case-audit2-cp-conversation-cli-and-member-routines-3-small-2 実行Summary

- Task: test-case-audit2-cp-conversation-cli-and-member-routines-3-small-2
- Worker: slot-2
- Attempt: 97023d96-c353-40fd-9851-b0443573cf70
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T03:39:52.288Z

## 実行結果

固定コミットe093d39b45979b5e05303a6bb7f6600b8e4b0c6fの指定15宣言を判定した。既存の製品経路テストと重複する3件と、公開経路から到達しない不正な内部入力を扱う1件を削除可とし、他の11件は残す。DBやアプリは実行していない。

## 変更Path

- なし

## 検証

- CASE|tests/unit/awop-09-23-member-removal/project-member-removal.test.ts|49|残す|管理者が自分を対象に指定すると自己脱退となる。防止が欠けると対象外の操作が実行され得る|requirements/02-project-access.md:133、src/control-server/project-access/project-member-removal.ts:208: 確認済み
- CASE|tests/unit/awop-09-23-member-removal/project-member-removal.test.ts|71|残す|認可後に管理者権限が失効し得るため、mutation内の再確認に操作主体を渡す必要がある。欠落すると再確認が省略され得る|src/control-server/project-access/project-member-removal.ts:216、src/control-server/persistence/membership-repository.ts:831: 確認済み
- CASE|tests/unit/awop-09-23-member-removal/project-member-removal.test.ts|92|削除可|古い参加者versionの競合を誤変換するとクライアントが不適切な結果を受ける。既存DBテストが実際の古いversion、409、理由、無変更を製品経路で確認する|tests/integration/awop-09-23-member-removal/member-removal.test.ts:858、tests/integration/awop-09-23-member-removal/member-removal.test.ts:882、src/control-server/project-access/project-member-removal.ts:174: 確認済み
- CASE|tests/unit/awop-09-23-member-removal/project-member-removal.test.ts|110|残す|表示名不一致または削除済み参加者への再要求で、永続化エラーから拒否理由への変換を誤ると正しい結果を返せない。既存DBテストは重複を確認するが表示名不一致の変換は代替しない|src/control-server/project-access/project-member-removal.ts:177、tests/integration/awop-09-23-member-removal/member-removal.test.ts:752: 確認済み
- CASE|tests/unit/awop-09-23-member-removal/route.test.ts|132|残す|CSRF証明なしのブラウザー削除要求を通すと第三者による状態変更を許し得る。認証・削除呼出し前の拒否を確認する|tests/unit/awop-09-23-member-removal/route.test.ts:148、src/app/api/projects/[projectId]/members/route-implementation.ts:410: 確認済み
- CASE|tests/unit/awop-09-23-member-removal/route.test.ts|159|残す|管理者の確認済み入力を削除サービスへ渡す際に対象、version、名前または主体を取り違えると、意図しない対象や古い確認で処理し得る。成功応答も確認する|tests/unit/awop-09-23-member-removal/route.test.ts:168、src/app/api/projects/[projectId]/members/route-implementation.ts:671: 確認済み
- CASE|tests/unit/awop-09-23-member-removal/route.test.ts|191|残す|削除確認用snapshotに退会済み参加者や誤ったversionが混入すると、管理者が不正確な対象を確認する|tests/unit/awop-09-23-member-removal/route.test.ts:201、tests/unit/awop-09-23-member-removal/route.test.ts:222、requirements/09-interface-and-artifacts.md:5: 確認済み
- CASE|tests/unit/awop-09-23-member-removal/route.test.ts|241|削除可|非管理者による削除の拒否が欠けると権限外の操作を許す。既存DBテストは実際のMember sessionから403とPROJECT_SCOPE_DENIEDを確認し、対象membershipがACTIVEのままであることも確認する|tests/integration/awop-09-23-member-removal/member-removal.test.ts:812、tests/integration/awop-09-23-member-removal/member-removal.test.ts:882、requirements/02-project-access.md:127: 確認済み
- CASE|tests/unit/awop-09-23-member-removal/route.test.ts|270|残す|余分なフィールドを含む公開要求と古いsnapshotは現実に送信可能。前者の400と後者の409・STALE_VERSIONを区別できなければ不正要求や再確認の必要性を正しく伝えられない。DBテストは後者のみを代替する|tests/unit/awop-09-23-member-removal/route.test.ts:278、tests/integration/awop-09-23-member-removal/member-removal.test.ts:858、src/app/api/projects/[projectId]/members/route-implementation.ts:619: 確認済み
- CASE|tests/unit/awop-09-23-member-removal/route.test.ts|302|残す|URLとbodyのProject IDが異なる要求で、拒否結果を要求対象に結び付けられないとクライアントが結果を解釈できず、対象境界を誤り得る|tests/unit/awop-09-23-member-removal/route.test.ts:303、src/app/api/projects/[projectId]/members/route-implementation.ts:619、requirements/02-project-access.md:115: 確認済み
- CASE|tests/unit/awop-09-23-member-removal/route.test.ts|333|残す|最後の管理者、表示名不一致、重複、処理不完了の各結果を成功と誤報すると削除状態を誤認する。既存DBテストは重複を確認するが残る結果の応答変換を代替しない|tests/unit/awop-09-23-member-removal/route.test.ts:334、tests/unit/awop-09-23-member-removal/route.test.ts:362、tests/integration/awop-09-23-member-removal/member-removal.test.ts:752、requirements/09-interface-and-artifacts.md:5: 確認済み
- CASE|tests/unit/awop-09-23-member-removal/task-waiting-adapter.test.ts|126|削除可|実行中参加者の削除時にTaskまたはExecutionをWAITINGにできないと安全停止を誤表示する。既存DBテストが本番構成から両状態、waitingInfo、履歴を確認する|tests/integration/awop-09-23-member-removal/member-removal.test.ts:577、tests/integration/awop-09-23-member-removal/member-removal.test.ts:678、requirements/02-project-access.md:119: 確認済み
- CASE|tests/unit/awop-09-23-member-removal/task-waiting-adapter.test.ts|171|残す|対象Taskの収集後に状態が変化した場合、古い停止処理を適用すると状態や履歴を壊し得る。adapterがIN_PROGRESS以外を更新前に拒否することを確認する|src/control-server/project-access/project-access-mutation.ts:361、src/control-server/project-access/project-access-mutation.ts:262、src/control-server/project-access/project-access-mutation-adapters.ts:428: 確認済み
- CASE|tests/unit/awop-09-23-project-deletion/persistence.test.ts|29|残す|削除transactionのserialization failureやdeadlockとその他のDBエラーを誤分類すると、利用者に不適切な再試行結果を返す。競合DBテストはP2010の個別metadataと非retry対象の区別を代替しない|src/control-server/persistence/project-deletion-repository.ts:150、src/control-server/persistence/project-deletion-repository.ts:973、tests/integration/awop-09-23-project-deletion/project-deletion.test.ts:710: 確認済み
- CASE|tests/unit/awop-09-23-project-deletion/persistence.test.ts|53|削除可|空やnullのactor、無効なversion・名前・日時・generationをサービスへ直接渡すケース。公開経路では要求をparseし、actorは検証済みsession、日時とgenerationはサーバー側で取得・検証してから呼び出すため、この不正入力群はテスト内の直接呼出しでしか示されていない|src/app/api/projects/[projectId]/route-implementation.ts:493、src/app/api/projects/[projectId]/route-implementation.ts:503、src/app/api/projects/[projectId]/route-implementation.ts:545、src/control-server/project-access/project-deletion.ts:48: 確認済み

## Findings

- 報告（未検証）: 削除可の判断は、参照した既存テストを維持し、DB統合テストを必須環境で実行することを前提とする。DB統合テストは環境条件によりskipされ得るため、skipを成功とは扱わない。
- 報告（未検証）: 参照した要件と製品経路は読み取りによる確認であり、テスト実行結果ではない。

## Follow-up

- なし
