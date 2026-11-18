# CLI 会話の Runner 所属判定

会話の送信・結果読取と Request の履歴取得で重複していた Runner の Project 所属、Session、Restore Generation の判定を共通化した。CLI 会話で受け付ける操作も、送信可能な操作と読取専用の操作を明示した。

別 Project、別 Runner、無効な所属、古い Session・Generation は、会話の書き込みや結果・履歴の読取前に拒否する。ACTIVE と ALLOWED の所属は従来どおり受け付ける。

- Control Plane の対象テスト 123 件が成功。CLI 会話、Request 履歴、会話 Transport、Request Plan Control を確認した。
- 対象を含む TypeScript 型検査、対象 ESLint、差分の空白検査が成功。検証した 3 ファイルが反映後の内容と一致することを確認した。
- 実 DB を含む横断検証は最後にまとめて実施する。
