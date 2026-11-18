# RunnerのHTTP応答判定

- Task、会話、Remote Cancelで重複していたHTTPの再試行可否を共通化した。認証エラー、古いSession、Remote Cancelの期限切れ応答はそれぞれ既存の判定を優先する。
- 408・425・429、通常の4xx、5xxと境界値を確認し、変更前後のStatus読取順を比較した。型検査、関連テスト、差分の形式検査が成功した。
