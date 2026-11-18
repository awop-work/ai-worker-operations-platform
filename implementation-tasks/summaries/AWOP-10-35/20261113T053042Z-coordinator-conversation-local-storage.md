# Request 会話のローカル保存

- 対象: Control Plane の Request 会話 Transport のメモリ内 Operation 保存。
- ローカル保存が自分自身を再帰的に呼び続ける不具合を修正し、既存の Runner Session 情報を保存時に引き渡す。
- 修正前に追加テストで無限再帰を再現。修正後は新規保存、同一内容の再送、異なる内容の拒否と、会話 Transport／Request Plan の関連テストが成功した。型検査、ESLint、差分の空白検査も成功し、反映内容と検証内容の一致を確認した。
- 実 DB と横断検証は最後にまとめて行う。
