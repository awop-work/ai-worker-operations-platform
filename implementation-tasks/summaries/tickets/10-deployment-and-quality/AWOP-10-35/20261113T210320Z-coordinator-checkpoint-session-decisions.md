# CheckpointとSessionの判定整理

- Checkpointの入力、Transportスコープ、Task Contractの確認を整理した。Runner会話処理の登録済み本人・Runner・接続先・Generationの照合を、実行と状態確認で共通化した。
- スコープ・Contract・登録情報の各不一致を拒否するテストを追加した。関連テストを変更前後で実行し、Checkpointと登録情報の読取順も比較した。型検査と差分の形式検査が成功した。
- 実Git・Native検証は横断確認時に実施する。
