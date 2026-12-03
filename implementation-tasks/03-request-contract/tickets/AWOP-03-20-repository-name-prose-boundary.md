# AWOP-03-20: 日本語に続くリポジトリ名の誤検出修正

- 状態：DONE
- 優先度：P0
- 見積もり：1人日
- 対応要件：requirements/03-request-contract.md 6.1、利用者修正指示
- 対応AC：該当なし
- 依存：AWOP-03-18

## 目的

仕様チャットで連携済みリポジトリ名に日本語の説明が続いても、パスの誤検出でAI返答を停止させない。

## 調査事実と方針

実際の停止した返答を固定出力で検査したところ、提供済みRepository名に続く日本語まで一つのパス候補として比較し、LOCAL_PATH_CANDIDATEで拒否していた。Repository名を引用した場合だけ同じ返答が通った。AI応答形式やMap提供量の問題ではない。

日本語の文章に隣接する、許可されたRepository名だけをパス候補から分離する。引用された参照と構造化path／pathsは全文を従来通り検査する。本文自体は書き換えない。

## Write Scope

- `src/runtime/cli-adapters/conversation-path-boundary.ts`
- `tests/unit/conversation-path-boundary.test.ts`
- `tests/unit/request-intake-conversation.test.ts`

所有RepositoryはRunner。正式Ticket・領域索引・実行順・Summaryと局所反映・配布ArtifactもCoordinatorが更新する。

## 対象外

絶対パス・秘密パスの許可拡大、ユーザー会話の再送・仕様の手動保存、Protocol契約変更、DB変更、Commit・Push・PR。

## 受け入れ条件

- [x] 提供済みかつ許可されたRepository名に日本語が前後・連続しても通常会話の返答を取り扱える。Map未提供の連携Repository名も説明できる。
- [x] 未許可Repository、範囲外・絶対・秘密・エンコード・Traversal参照、引用参照と構造化path／pathsの検査は維持する。
- [x] 修正前失敗・修正後成功の回帰検証、型検査、固定Providerでの応答境界を確認する。
- [x] 署名・公証済みRunner 0.1.48をダウンロード版とインストール済みに反映し、既存登録・設定を保持する。

## 検証

- [x] パス検査とCLI Adapter／仕様チャットの関連Test。
- [x] 候補の型検査と実Runtime／公式配布物の検証。
- [x] 署名・公証、配布hash、稼働版と既存設定の照合。

## 権限

既存の署名・Apple公証・ローカル配布・インストール更新の許可を引き継ぐ。実ユーザーのAI要求は新規作成・再送しない。

## 完了記録

[実行Summary](../../summaries/tickets/03-request-contract/AWOP-03-20/20261008T001438Z-coordinator.md)。同梱Runtimeで118件成功、実際に停止した返答も更新後Adapterの固定出力検査でSUCCEEDED。署名・公証済み0.1.48の配布・インストール更新と再起動・設定保持を確認した。
