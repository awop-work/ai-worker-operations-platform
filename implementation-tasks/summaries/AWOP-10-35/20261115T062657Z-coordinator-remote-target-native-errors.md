# Remote Cancel対象の保存エラー整理

- Remote target binding保存処理の独自Error生成・発行済み管理を削除し、組み込みErrorを直接使用する。内部診断の理由はメッセージに保持し、製品コードで例外のメッセージを認可判定には使わない。
- Project／Task／Snapshot／Repositoryの照合、stale・不一致・重複の拒否とトランザクションの中断を維持した。
- 関連Unit 40件、隔離した実DBのtarget bindingとRunner通信の結合テスト各1件、対象型検査・Lint・差分検査が成功。Runner通信テストは無関係なローカルメール設定を外して実行した。
