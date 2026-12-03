# AWOP-03-10 ローカル実装の記録

- 状態: 実装・署名公証・通常稼働Source・配布・インストール反映を完了。本人による再登録待ち。
- Commit・Push・PR: 未実施。

## 成果

仕様チャット横に手動の「影響を確認」を追加。既存Operation輸送を使うREQUEST_IMPACT_ANALYSISを本人Runnerへ送り、現在の会話・現行Map・関数と関係・解析情報から参考結果を得る。名称・Repository名・関連Path・理由・変更候補/参照のみを一覧と選択詳細で示す。Operation記録以外に新しい状態を設けず、Request/Contract/Task/Mapを更新しない。

APIは単一POSTの初回受付と同一キー再取得を扱い、Webは取得中だけ5秒間隔で確認する。離脱・Request切替後の応答を無視し、再試行は新しいキーを使う。不足による未特定と確認済みの該当なしを分ける。

## 検証済み

- Protocol全体143件、本人/Identity/現行Map参照、未掲載Path・Accessor・越境・秘密情報・件数上限を検証。承認待ちContextは読取専用Operationだけに限定。
- Runner新規35件と既存関連79件成功。CODEX/CLAUDE subprocess wrapper、read-only CLI引数、MCP無効化、64KiB上限、CLI実行前後の許可、Graph/複数Repoの中立Directory、固定応答と重複Resultを検証。
- Web新規10件成功。API Parser・click/poll/retry/cancel/failure・遅延応答・不足表示を検証。型検査・Lint成功、Production Build成功（最終Parser上限と文言変更は関連Test/型/Lintで検証）。
- 0.1.41 unsigned候補の55件、公式App/DMG検証とpacked Runtime/Protocol一致を確認。

## Control Plane最終受入

- 専用awop_test DB結合66件成功（skipなし）。手動Graph解析、承認待ち、最新会話/Map/認可拒否、非更新、通常返信待ちとの同居、既発行Context 1/2互換を検証。
- Unit/API40件成功。並行同一キー、16,384-byte境界、秘密情報の除外、Assessment保存と改変拒否、本番ResolverからAPIへのService引継ぎを確認。
- Prisma生成/Schema検査、compile、Lint、差分検査成功。読取専用Waveレビューで見つけた本番Resolver欠落と1byte超過を修正して再検証。
- Control PlaneのNext.js Production Build成功。新しいimpact-analysis RouteがBuildの出力に含まれることを確認。最終API単独9件も成功。

## 実反映と利用再開

利用者許可後、署名・公証済み0.1.41を配布と新規インストールへ反映。ローカルの保存項目を追加し、通常Source/依存80項目を照合した。既存Web/Control Planeを再読み込みし、HTTPSダウンロードHTTP200とSHA-256一致を確認。

利用者が通常手順で旧Runnerをアンインストール済みだったため、再登録・AI CLI設定・Repository連携が必要。Appの起動は確認済み。画面操作ツールの起動失敗により実画面操作と実AI判断は未検証。利用者のTask/解析要求は作成していない。
