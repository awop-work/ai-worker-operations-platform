# Requester Runner Supervisorのエラー整理

- 独自Error生成ファクトリーを除き、既存の失敗境界で組み込み`Error`を送出する。code・field・nameと発行元識別を維持し、認可、dispatch、Result受入の呼び出し側を更新した。
- 変更前後の75個の失敗呼び出しとメッセージ定義を比較した。Requester所有Runnerの選択、オフライン、古い世代や重複Resultの拒否を含む関連Unit／局所Integration 45件、専用テストDBの隔離スキーマでDraft lifecycle Integration 5件が成功し、skipはなかった。アプリと対象テストの型検査、対象Lint、差分検査も成功した。
- 独立した読み取りレビューで認可・送信・Result処理の具体的な回帰は見つからなかった。指摘されたfieldと未対応schema versionのメッセージ確認を実際の失敗経路へ追加した。正式受入は別途必要。
