# AWOP-03-16: 仕様確認時の影響確認と結果配送の停止解消

- 状態：DONE
- 優先度：P0
- 見積もり：1人日
- 対応要件：requirements/03-request-contract.md 6.4、利用者追加指示
- 対応AC：該当なし
- 依存：AWOP-03-15

## 目的

保存されたタスク仕様の確認と同じタイミングで影響確認を提供し、Runner再接続や通信の停止で確認中から動かなくなる不具合を解消する。

## 対象

WebとControl Plane。必要性が確認された場合のみRunnerの配送処理を修正する。既存Group Branch・未Commit差分を保持する。検証後に稼働Sourceへ反映する。

## 対象外

自動影響分析、仕様やTaskの自動変更、利用者の既存操作の無条件な再実行、Commit・Push・PR。

## 調査事実と方針

直近の手動影響分析はRunner JournalでSUCCEEDEDだがServerの結果は未保存で、Commandが古いCLOSED SessionのCLAIMEDに残っている。通常会話の再接続回収は影響分析を対象外としている。画面には通信が終わらない場合の待機終了がない。

同じRunner・世代・Request・権限・最新Commandの条件を維持した配送回収が成立する場合だけ既存Journal結果を利用する。Context／Map更新等の不整合では結果を適用しない。画面の通信停止は分析失敗と断定せず、同じ操作の状態を再確認できる表示にする。

## Write Scope

- Web: `src/app/request-contract-approval.tsx`、`src/app/request-impact-analysis.tsx`、`src/app/request-impact-analysis-api.ts`と対応Test。
- Control Plane: `src/control-server/persistence/request-conversation-operation-repository.ts`、`src/control-server/request/request-impact-analysis.ts`と対応Test。
- Runner（必要性を確認した場合）: `src/runtime/runner-conversation.ts`、`src/transport/conversation-transport-http.ts`と対応Test。
- Ticket索引、要件の該当段落、Summary、局所Acceptance Artifact。

## 受け入れ条件

- [x] 保存されたタスク仕様を確認できる場合だけ影響確認ボタンを表示する。
- [x] 同じRunnerの再接続後、現在の権限・世代・Request／Context／Mapを検証した結果だけ受信できる。古い結果・別Runner・権限失効は拒否する。
- [x] 通信が応答しない場合に確認中のボタンが永久に無効にならず、同じ操作の状態を再確認できる。自動で新しい分析を開始しない。
- [x] 影響結果の成功・失敗・再確認と表示条件を局所Testで検証し、永続Session回収は実DBで検証する。
- [x] 稼働Sourceへの反映を照合し、Runner変更がある場合は配布・インストールを同時更新する。

## 検証

Web操作Test・型検査・変更Lint、Control Plane影響確認Test・実DB再接続／否定系、変更差分確認、統合Snapshotの読み取り専用レビュー。

## 完了結果

Web UI／API14件と会話UI19件、Control Plane Unit6件と隔離実DB24件がすべて成功。修正前の再接続回収漏れと、新しい分析の開始後に古い結果が適用される不具合を再現して検査を追加した。結果適用の既存Project LockとMigrationの外部キーがCommand挿入を直列化することも実DBで確認し、余分なLockは追加していない。

型検査・変更Lint・差分確認・最終読み取り専用レビューが成功。稼働Source／Test8ファイルを変更前保存とhash照合付きで反映し、Web HTTP200、再読込後のServer health HTTP200、影響確認経路HTTP405（未認証GETのため操作なし）を確認した。Runner Source・配布・インストールは既存0.1.46のまま利用する。

新規実AI分析、利用者Requestの承認・Task作成、Commit・Pushは行っていない。Sessionが切り替わった原因自体は未確定で、今回は結果配送と画面待機の停止解消を対象とした。
