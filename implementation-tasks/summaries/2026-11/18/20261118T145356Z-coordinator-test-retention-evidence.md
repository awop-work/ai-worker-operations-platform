# AWOP テスト削除判定の再調査

- Worker `coordinator`
- Attempt 手動調査
- Outcome `completed`
- Execution Repository `spec`
- Updated At `2026-11-18T14:53:56Z`

## 実行結果

[前回の集計](./20261118T141608Z-coordinator-test-file-deletion-verdict.md)を、初回分類でA以外だった294本の実装・要件・代替テストの確認を基に更新した。削除可1本、入口移設後に削除可4本、スキーマ検証移設後に削除可3本、保持286本。各ファイルの判断とソース行を[削除判定台帳](../../../../docs/audits/2026-11-18/test-retention-decisions.md)に記録した。

## 変更Path

- `docs/audits/2026-11-18/test-retention-decisions.md`
- `docs/audits/2026-11-18/test-suite-classification.md`

## 検証

- 5リポジトリの固定main、対象294本の一致、各根拠行、Markdown参照、`git diff --check`を確認した。
- Control Planeの隔離PostgreSQLで、結果継続11件、再送防止4件、C8本体1件、旧Providerテスト11件、旧スキーマの抽出テスト1件が成功した。同名Unitは3組計119件が成功。追加境界58件、RunnerのNative境界2件も成功した。
- ラッパーと本体の直接実行は双方で参加者削除13件、Project削除9件、Web承認38件が成功した。
- FinalizerのDB版は3件成功・1件失敗。スキーマ定義は5件成功・1件失敗。上記の選択実行はすべてSkip 0。全CI、署名付きApp、実VM、実AI CLI、Web実ブラウザは対象を限定してコードを照合した。

## Findings

- FinalizerのDB版では不完全な先行Commitを拒否したものの、期待する拒否コードを確認できなかった。スキーマ定義の固定一覧は現在のMigration追加に追随せず、旧3テーブルの列・索引・外部キーの検証に到達しない。
- 旧Provider二重許可は廃止済み。Project削除は現在も旧テーブルを処理するため、スキーマ検証は現行のDB Gateへ移す必要がある。

## Follow-up

- 旧Runner Gateテストの削除時は、Control Planeの現行受入手順にある参照を更新する。入口とスキーマの移設対象は移設先で動作を確認してから削除できる。テストソースの変更は今回の依頼範囲外。
