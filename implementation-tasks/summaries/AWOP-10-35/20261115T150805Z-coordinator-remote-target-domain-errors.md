# Remote Cancel対象の検証エラー整理

- Remote targetの検証で使っていた独自Error生成・発行済み判定を廃止し、組み込みErrorを直接使用する。保存層で同じ失敗を再生成していた変換も削除した。
- Project／Task／Snapshot／Repositoryの照合、stale・不一致・重複の拒否、失敗時のトランザクション中断を維持した。製品側はエラーメッセージで認可を判定しない。
- 取消関連Unit 90件、隔離した実DBのtarget bindingとRunner通信の結合テスト各1件、対象型検査・Lint・差分検査が成功。Runner通信テストは無関係なローカルメール設定を外して実行した。
