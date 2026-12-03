# AWOP-10-35 実行Summary

- Worker: `coordinator`
- Attempt: 手動確認
- Outcome: `partial`
- Execution Repository: `protocol`, `web`, `control-plane`, `runner`
- Updated At: 2026-10-31T05:00:00Z

## 実行結果

条件分岐の修正結果について、変更前後の実際の関数を比較し、値とプロパティの読み取り順を確認した。利用者の個別承認を受け、Evidence、Runner配布情報、VMの観測、Impact Reviewの4箇所も直接整理した。

追加の個別承認を受け、Contract VersionのProject／Request／Requester照合と、初期解析SupervisorのOwner／Runner／Session照合を個別の判定に整理した。後者はGeneration取得の条件と順序を維持した。

追加の個別承認を受け、FinalizerのPull Request情報について、headとbaseのブランチ判定を元の順序で分けた。

追加の個別承認を受け、Requestの取下げ情報と承認済みRequestの識別子を独立して検査するよう整理した。

## 変更Path

- Control Plane: `src/app/api/projects/[projectId]/requests/route-serialization.ts`
- Runner: `packaging/release.ts`、`src/runtime/installed-vm-task-boundary.ts`、`src/runtime/task-workflow-results.ts`、`src/runtime/remote-cancel-production-host.ts`、`src/finalizer/git-finalizer.ts`

## 検証

- Protocolの4つの識別子比較は39通りで一致。関連テスト65件が成功。
- WebのFinalizer所有判定は4通り、Map初期解析の判定は6通りで一致。Mapの関連テスト15件が成功。
- Webの担当者選択は72通り、承認画面のGate情報は16通り、統合確認の状態判定は17通りで一致。統合確認の関連テスト90件が成功。
- Control Planeの待機再開・Result再送・Finalizerについて、当時のソースで実DBテスト30件が成功。後続のソース変更には再検証が必要。
- Runnerの監視認可は変更前後の実際の処理を20通り比較し、結果、プロパティの読み取り順、通信開始順が一致した。 チェックポイントのSession照合も9通りで結果・エラー・読み取り順が一致した。
- Protocolの現行スナップショットで210件が成功し、パッケージの公開先12件を確認した。Webの前回スナップショットでは通常126件と画面・API641件が成功した。Webと各Consumerの後続変更には再検証が必要。
- 直接反映した7箇所は承認済み修正案と内容が一致し、差分検査が成功。初期解析の照合は変更前後の実処理を13通り、ブランチ判定は6通り比較し、結果と読み取り順が一致した。
- Control Planeのレビュー前スナップショットでは通常テスト2347件が成功し、321件はDB統合テストのためスキップされた。別途、再送・競合・Transport・Request・Human Gate・Claim・Cancelの実DBテスト57件がスキップなしで成功した。レビュー後のRequestとHuman Gateの変更について再検証を行う。
- Runnerのレビュー前スナップショットでは型検査、ネイティブ3部品のビルド、未署名配布ディレクトリとDMGの検証が成功。通常・統合テストの環境制限による失敗は該当ケースの再実行ですべて成功した。実VM確認2件と署名済み配布物の確認1件はスキップされた。レビュー後の配布判定等の変更について再検証を行う。
- Webの通常テスト126件、画面・APIテスト641件、ビルド、分離したローカルデータによるブラウザ検証が成功した。
- Requestの取下げ・識別子判定は27通り、Contractの判定は11通りで変更前後の結果と読み取り順が一致。関連単体テスト38件と実DBテスト16件が成功した。
- Human Gateの一覧項目は14通り、操作結果は18通りで変更前後の結果と読み取り順が一致。後続の回帰テスト追加後、関連単体テスト19件とテストの型検査が成功した。操作結果の修正後、実DBテスト9件とWeb側の型検査も成功した。
- Runnerのプロファイル検証は16通りで変更前後の結果と読み取り順が一致。修正後の型検査、関連単体テスト21件、統合テスト3件、未署名DMGの作成・検証が成功した。
- 最終Runnerソースでは、Finalizer・Transport等の単体テスト105件、C11統合テスト2件、実Gitによる内容照合1件が成功。後続の最終ブラウザ検証も、分離したローカルの確認用データで成功した。
- WebのMapと初期解析で独立した条件を分離した後、変更前後の実装を163通り比較し、結果と対象プロパティの読み取り順が一致した。現行ソースでMap関連103件、通常テスト126件、Lint、型検査、ビルド、ローカルのブラウザ検証が成功した。検証後にWebとProtocolのソースが一致することも確認した。

## Findings

- Protocolの読み取り順比較は各フィールドの一致と単独不一致を対象とした。
- WebのMap比較では依存する入力検証関数を代替した。画面全体の動作は別途検証する。

## Follow-up

- 最終差分の独立レビューと各作業の受け入れを完了する。スキップされた実VM・署名済み配布物の確認は実施済みと扱わない。

## Additional verification

- Control Plane integration projection: 35 before/after cases matched in result and property-read order. Nine focused unit tests, type checks and lint passed. The existing DB fixture failed with both old and current serializer; a temporary fixture aligned with current waiting and membership rules passed seven integration and contract tests. The fixture was updated without changing production authorization; current typecheck and lint, seven isolated database and contract tests, and the final local browser smoke passed. The serializer received an independent review; both changes were accepted.

- Additional comparisons: Map serializer 43 cases and Task/Plan serializer 19 cases matched previous outputs and descriptor reads. Finalizer Draft PR target checks matched six cases; three actual Finalizer runs confirmed mismatched targets stop before Git or PR calls.

- Request conversation, approval and Contract Version serializers matched their prior implementations for 11, 13 and 20 cases respectively, including descriptor order and frozen output. The Contract Version comparison used a substitute for the Contract parser. Conversation history unit tests passed 16 cases; Request Contract read unit tests passed seven cases.
- The current Control Plane and Protocol snapshot passed isolated DB checks for Request Contract read (2), transport (1), resume (14), Result replay (3) and Finalizer reconciliation (13), without skips. Request Plan passed two cases after the missing test-database cleanup tool was built in the isolated snapshot; the first attempt had passed its test body but failed its cleanup hook.
- Runner Owner selection matched 15 cases, initial-analysis binding matched seven, and approved-plan context matched 19, including property-read and call order. Runner workflow unit tests passed 70 cases. Some formal acceptance evaluations remain pending.
- Independent read-only reviews found no actionable regression in the scoped Request serializers, Runner authorization and checkpoint guards, or Task transport guards. The Task transport review did not cover runtime concurrency or unrelated repositories. Current Request unit tests passed 23 cases and Task transport unit tests passed 22 cases.
- The Baseline production integration fixture lacked CLI availability and Runner readiness for both its original and rotated Sessions. The test-only fixture was updated without changing production behavior or removing its offline and old-session assertions. On the updated source snapshot, its isolated database test passed, the Baseline route suite passed 14 cases, test typechecking passed, and lint had no errors.

- Task transportの残った独立条件を整理し、認証情報・セッションの読み取り順を確認する単体テスト23件が成功した。独立レビューでは条件評価順や認可・更新順の回帰は見つからなかった。最終の実DB確認は後続で行う。
- Request Planの再送照合で依存関係の不一致と省略IDの対応を確認し、本番トランザクションの受け入れ検査を維持する修正候補を反映した。分離した試作では型検査、対象単体テスト69件、実DBテスト7件が成功した。本番のRunner結果受理を通る回帰テストと最終検証は未完了。
- 反映後のControl Planeで型検査・対象単体テスト92件・Lintが成功。分離DBではPlan 7件とTransport 1件が成功した。本番受信テスト群は145件成功、追加した3件が競合するテストデータの作成時に失敗したため、データを修正して再検証する。ID省略時のローカル再送も失敗を再現し、修正が必要。
