# Generic Analyzerの大容量・過去Commit確認

- Task: AWOP-08-02
- Worker: Coordinator
- Outcome: 追加検証。正式受入は未了。
- Execution Repository: control-plane
- Updated At: 2026-11-07T12:13:10Z

同じ生成済みテストで、Git tree／diffの大容量出力、多数の通常ファイル、1 MiB超のbinaryと通常ファイル、過去Commitを解析するときの現在Worktreeとの分離を確認した。5件成功、失敗・skipなし。先の5件と合わせ、対象Integration Test全10件が同じSourceで成功した。

テスト前後で、記録済みのコンパイル対象154ファイルのハッシュは変わっていない。Git操作はテスト自身の一時Repositoryに限定した。
