# AWOP-04-13-C3 Checkpoint受領証の復元世代照合

- Worker: Coordinator
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-03T14:55:15Z

## 実行結果

ProtocolのCheckpoint受領証は復元世代を10進文字列として受理する。Control Planeの保存処理が現在の世代を数値のまま比較していたため、正規の受領証でも保存処理に進めなかった。現在の世代から同じ形式を作り、従来のProject、Repository、Task、Execution、Runner、Sessionと停止命令・結果の一致を確認する。

## 変更Path

- `crates/awop-control-plane/src/runner_task_checkpoint_store.rs`

## 検証

- Control Plane `3dc0c73` の作業ツリーで `cargo test --locked --offline -j 2 -p awop-control-plane --lib checkpoint_store` は1件成功。Protocolで検証済みの正規受領証が保存条件のidentity照合を通り、別世代、別Session、別Execution、別Repository、別結果を拒否する。数値の受領証はProtocolで拒否することを確認した。

## Follow-up

- 現在のControl PlaneのDBで、通常の停止結果からMetadataとEvidenceを保存し、再送後も1組に収束することを確認する。
