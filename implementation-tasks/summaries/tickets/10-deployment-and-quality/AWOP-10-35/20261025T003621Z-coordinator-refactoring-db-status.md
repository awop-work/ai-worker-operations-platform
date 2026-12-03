# AWOP-10-35 継続作業・DB検証記録

2026-10-25 00:36 UTC。先行記録のSafety実DB未実行を更新する。リファクタリング全体は未完了。

## 実装と局所確認

- Control Plane：Safety計測ヘルパーが通常の`COMPLETED`と、既存の正当なsafe-stop解析を通る`SUCCEEDED`を区別するよう修正。既存8件成功、正当なsafe-stop入力だけを直した変更前再現は7件成功・1件失敗、修正後9件成功。追加した不正入力11通りは送信されない。全load型検査・対象lint・差分確認に成功。
- Web：担当者応答を本人情報・候補・能力・編集可否などの判断へ整理。既存4件と拡張16件が変更前後で成功。読み取り順・例外・結果の172比較が一致し、返却式と既存Error定義を保持。
- Web：配布情報のプラットフォーム・実行環境・署名表示・公証表示とURL検証を整理。既存67件、拡張72件、変更前実装に拡張テストを当てた72件が成功。読み取り・decode・Error identityなど36比較が一致。既存の表示文字列の判定方針は変更していない。
- Control Plane：Session認証のError3種を通常の関数と発行済みオブジェクトのguardへ移行。Workerは既存11件・修正後16件成功と報告。Rootが全4ファイルの差分と追加5テストを読み、検証成果物を確認中。認証設定Error、永続化処理と共有ヘルパーは保持。

Worker完了とRootの局所確認、Jevを含む正式受入は別に管理する。Safety計測・Web担当者応答・Web配布情報の各報告評価は閾値未満の項目が残る。同じ根拠での再評価、閾値変更、強制受入は行っていない。

## Safety・Artifactの実DB結果

Source manifest `3d9a3aa3bc6d5f44cd9c72eb4617fb0af8059540fb31513898792a4e8ce9acec`の1295ファイルを照合した専用DBで確認。

| 対象 | pass | fail | skip |
|---|---:|---:|---:|
| Safety計測の正規経路 | 1 | 0 | 0 |
| Safety・admission・replayの否定系 | 28 | 0 | 0 |
| Artifact保存・共有transaction・Project境界 | 30 | 0 | 0 |

正規経路では4回のHTTP受領、backlog中の受領、冪等再送、safe-stop、Lease失効、処理IDと終了状態を確認。起動失敗を意図的に注入した別copyでは期待した1件の失敗と、Owner停止・接続解放・schema削除を確認した。この失敗注入を通常の成功件数には含めない。以前のHTTP409とヘルパー入力拒否の失敗記録は保持。

既存DBを使用せず、ローカルの既存イメージから作った専用の使い捨てDBを使用した。共有Prisma Clientの再生成は行わず、作成したコンテナとschemaの後始末を確認した。

## 過去7組のDB失敗を現行snapshotで再確認

Session認証Errorの変更前に同じ1295ファイルの対応を再確認し、各組に別々の新規専用DBを用意した。結果は42件中29件成功・13件失敗、skip0。全7コンテナを所有確認後に削除した。この結果は最終Control Plane全体検証ではない。

| 対象 | pass | fail |
|---|---:|---:|
| Clarifying ingress | 9 | 0 |
| Supervisor D0/D1/D2 | 9 | 3 |
| Durable proposal reservation | 1 | 2 |
| Workflow fault | 7 | 5 |
| Task transport C1 | 0 | 1 |
| Command outbox・Result replay | 3 | 1 |
| Taskless baseline confirmation | 0 | 1 |

Supervisor3件・reservation2件・outbox1件は、テストのProject削除前にAutomationSettingsを削除しておらず外部キー制約に違反する。WorkflowのFinalizer復旧にも共有fixtureの後始末で外部キー失敗がある。これらは6つの既存cleanup ownerに絞って修正契約を登録した。別のDONE条件2件・Result処理2件・Task transport1件・taskless確認1件は仕様と実装の照合が必要で、読み取り専用の調査契約を登録した。「以前から同じ失敗」で片付けず、原因別に解消する。

## 継続事項

Pairing Code永続化ストアのconstructor/prototype除去をWorkerへ割り当てた。Session変更の終了後に開始し、6つの処理とtransaction・replay・callbackを保持する。WebのCDP接続とRunner Finalizer Errorの関数化は、具体案を一時領域で型検査・比較済みだが変更リスク評価が未確定で、製品の対象ファイルへは未適用。

残るクラス・constructor模倣、複雑な状態判定、DB失敗の修正、現在の統合snapshotでのControl Plane／Web／Runner確認を継続する。Commit・Push・公開・Deployは実施していない。
