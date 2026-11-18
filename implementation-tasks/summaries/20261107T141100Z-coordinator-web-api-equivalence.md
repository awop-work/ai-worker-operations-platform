# Web API失敗時の変更前後比較

Dashboard・Task・Map・Draft・解析設定など7つの読取操作について、入力失敗コードとHTTP状態の組合せ、API実行時の例外、解析時の例外を含む140ケースを隔離環境で比較した。変更前後でError名・メッセージ、元の例外の再送出、要求先は一致した。

通信はすべて模擬Clientであり、実Browser、実Control Plane、実DBの確認ではない。Webの実ファイルは変更していない。
