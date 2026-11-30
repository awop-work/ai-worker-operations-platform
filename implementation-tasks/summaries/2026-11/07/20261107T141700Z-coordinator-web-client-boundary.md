# Web API Client境界の確認

Dashboard・Task・Map・Draft・解析設定の6つの読取操作を、実際の共通Browser API Clientと模擬HTTP応答につないだ。正常応答のJSON不正と401・403・404・409・503の計36ケースについて、変更前後の失敗分類、要求先、GET、same-origin認証、cache設定が一致した。

この36ケースは変更前後の型検査、Lint、既存APIテストと同じ隔離検証に組み込んだ。実Browserや実Control Planeへの接続ではなく、Webの実ファイルも未変更である。
