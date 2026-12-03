# Runnerの生成入口の整理

- Task: AWOP-10-35
- Worker: coordinator
- Outcome: 修正・局所検証済み。横断検証は未完了。
- Execution Repository: runner

## 変更

Journal、Transport Session、Heartbeat Lease、Checkpoint、再接続について、中継だけの生成関数を削除し、既存の `create...` 入口を実装そのものにした。Runner内の呼び出し元とTestを更新し、不要な旧入口を残さない。5つの実装本体は変更前と一致する。

## 検証

- Runner本体とTestの型検査、対象差分の検査が成功した。反映先が検証したSourceと一致することを確認した。
- Journal、Session、Lease、Checkpoint、再接続、Remote Cancelの関連Unit 122件が成功した。
- 実Git・Native・ブラウザを含む横断検証は最後にまとめて実施する。
