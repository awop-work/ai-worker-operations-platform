# Control Plane条件分岐の整理

- 会話TransportのHTTP応答をコードごとのswitchに整理し、Integration EvidenceのProject・Task・Snapshot・Repository・Branch・Commit・method・PR URL確認を個別の判定にした。元の評価順序と応答を維持した。
- HTTPコードの全分類と、Evidence不一致・PR URLの境界をテストへ追加。型検査、Lint、関連テスト37件、diff checkが成功し、独立レビューで判定の動作差は確認されなかった。
- 実DBおよび最終ブラウザ検証はこの変更では実施していない。
