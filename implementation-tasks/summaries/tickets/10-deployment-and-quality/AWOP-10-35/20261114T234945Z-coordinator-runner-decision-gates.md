# Runner 判断回答の照合整理

- 対象: AWOP-10-35 の Task 判断回答と認可境界。
- 変更: Runner の所有者・Binding・Session・Project 所属・担当 Task・待機中 Execution を、それぞれ条件に一致するデータの取得として表現した。拒否理由の優先順、Restore Generation の照合、回答済みの再送と更新条件を維持した。
- 検証: 関連単体テスト11件と分離した実 DB テスト5件が成功。Runner、Binding、Session、所属、担当者、Execution の不一致6種類は、変更前後とも同じ理由で拒否され、回答は未保存のままであることを実 DB で確認した。型検査、対象 Lint、差分空白検査も成功し、必須スキップはない。
- 未完了: 他の独自エラーと横断検証は引き続き対象。Formal acceptance、Hosted CI、Commit、Push は実施していない。
