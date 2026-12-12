# D3否定テストと現在のPhase 1要件

Control Planeの9種類の生成処理を整理した際、保存した変更前・変更後のソースから独立してコンパイルした同じ104テストは、両方とも103件成功・1件失敗だった。失敗はD3の「統合確認後にDONE条件が不足していればREVIEWを維持する」ケース。今回の生成処理の整理で生じた差とは認められないが、未解消のまま成功扱いにはしない。

Coordinatorは現在のテスト、DONE判定、Integration Confirmationと確定要件を照合した。テストは`baselineMapUpdated`を含む全8項目を順番にfalseにし、`integrationConfirmed`以外の全項目でDONE不可を期待している。

[Workflow要件](../../../../../requirements/04-workflow.md)・[Map要件](../../../../../requirements/08-maps.md)・[確定事項](../../../../../requirements/13-decisions.md)の2026-10-09 Phase 1追補は、Map未同期だけではDONEを止めず、`baselineMapUpdated=false`と既存Map Versionを保持することを定める。[Phase 1引渡し](../../../../../archive/handoffs/task-workflow-phase1-delivery-20261009.md)も同じ範囲を明記する。古いD3受入記録の8条件という説明だけで、この確定範囲を戻さない。

現在の`isImplementationTaskDone`はVerifier・Evaluator・Commit／Remote一致・Finalizer・統合確認・未解決Human Gateなしを要求し、Map同期は記録だけにしている。Integration Confirmationは証拠を検証した後に統合確認をtrueとしてこの判定を呼ぶ。この静的経路は現在の要件に一致する。

修正対象は既存D3テスト。現在も必須の条件を一つずつ欠落させる否定系、統合確認前のDONE拒否、証拠・Offline・stale・Finalizer・Revert等の他の否定系は維持する。Map未同期だけの場合は、他の必須条件と真正な統合確認がそろえばDONE可能で、未同期の事実と元の入力・Map状態を変更しないことを明示的に確認する。製品判定、要件、Schema、Map更新処理をこのテストに合わせて変更しない。

これは原因調査と修正方針の記録。テスト修正・検証・受入の完了記録ではない。

## 2026-10-25 18:15 UTCの追加確認

Workerのテスト修正後、Coordinatorが保存済みの変更前後のSourceと生成物を照合した。元の他4シナリオ、imports、fixture、helperの本文は一致する。必須7条件の否定系を維持し、真正な統合証拠を使うMap未同期の正の経路を追加した。製品Source 621ファイルは両段階で変更していない。

変更前は5件中4成功・1失敗、変更後は6件すべて成功し、fail／cancel／skip／todoは0。1,514成果物のHash、両段階349の関連入力、150生成Moduleと対象以外149生成Moduleの一致、要件・設定・依存の版を確認した。元の失敗はInspectorで`baselineMapUpdated`の期待不整合に対応付けた。成功したRuntime TestをCoordinatorが繰り返してはいない。

これはメモリ上のIntegrationの修正・検証記録である。実DB、Control Plane全体、今回の構造整理全体やJevによる受入を完了とするものではない。
