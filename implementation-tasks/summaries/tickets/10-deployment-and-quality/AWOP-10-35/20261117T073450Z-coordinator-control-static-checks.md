# Control Planeの静的検査

- Worker: coordinator
- Outcome: local checks passed with Git-index limitation; formal acceptance pending
- Execution Repository: control-plane
- Updated At: 2026-11-17T07:34:50Z

## 検証結果

- 現行入力に一致する隔離コピーで、製品・テスト・既存スクリプトとルート設定を対象にLintを実行し、エラー・警告なしで成功した。アーキテクチャ境界検査も現行Repositoryを対象に成功した。
- 既存のファイルサイズ検査と独自クラス検査をそのまま実行すると、Gitインデックスに残る削除済み36ファイルを読み取ろうとして失敗した。これは未コミットの作業ツリーでの実行結果であり、検査成功とは扱わない。実際のインデックスは変更していない。
- 別途、Git管理対象と未追跡対象から現存する1,370ファイルを列挙し、既存のファイルサイズ判定を適用した。失敗・読取エラーは0、警告は6。TypeScript／TSX 1,219ファイルの構文木を調べ、独自クラス宣言・式は0だった。照合前後の現存ファイルの結合SHA-256は `73e1968f636730e71a005f0754010452acec4ac0921d3a32ed0ce4ff97a66c71` で一致し、検証補助のTypeScriptは型検査を通過した。

## 留保

- 別途行った現存ファイルの確認は、Gitインデックスを実際に更新して実行する正式なCI検査の成功を意味しない。正式受入とHosted CIは別に扱う。
