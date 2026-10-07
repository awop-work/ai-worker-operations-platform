# AWOP-09-19-C19-R10: 初期分析のコードグラフとWeb反映

- 状態：DONE
- 優先度：P1
- 見積もり：4人日
- 対応要件：requirements/08-maps.md §13.1–13.3、§13.7、利用者追加指示
- 対応AC：該当なし（利用者追加指示）
- 依存：AWOP-09-19-C19-R7、AWOP-09-19-C19-R8
- Group Branch：coordination/initial-analysis-progress-20261006

## 目的

Runnerの初期分析でTS/JSの静的import・call関係を生成し、認可・Binding・Version fenceを維持して保存し、Webで表示する。awop-demoの実コミットの結果を同経路で反映する。

## Write Scope

- Protocol: runner-apiのGraph契約・Draft契約・exportsと対象Test。
- Runner: src/initial-analysis、src/analysis、packaging、package.json／lockと対象Test。
- Control Plane: analysis、baseline-analysis Route、Runner ingress、server-bootstrap、baseline-draft／analysis-binding永続化、Map read model／serialization、再帰コード関係のmigrationと対象Test。
- Web: project-mapsと対象Test。
- 仕様Repository: 要件08、対象Ticket・Summary・README・実行順。既存差分と並行R9を保持。

## 子Ticket

- R10-R: Runnerのコミット固定静的解析、metadataのみのtransport、runtime dependencyと検証。
- R10-C: CPの検証・immutable保存・Scope/Version fence、登録済みMapの管理者による明示的コードグラフ再解析。
- Coordinator: Protocol、Web、専用DB/実Runner/実画面受入、配布物準備。

## 固定契約

既存Draftのoptional codeGraphに version:1、analyzedPaths、nodes、edges、unresolvedCallsを追加。nodesはidentityKey、nodeKind(FUNCTION/MODULE)、displayName、sourcePath(string/null)。edgesはsourceIdentityKey、targetIdentityKey、relationKind(IMPORTS/CALLS)、sourcePath、line、referenceKind(VALUE/TYPE/STATIC_MEMBER)。File端点は既存file:相対Path。外部端点はMODULE、sourcePath:null。関数端点はFUNCTION、sourcePathは解析したFile。既存schemaVersion 1/過去のDraftは維持。未知field・不正Path・範囲外参照・参照欠落は拒否。型専用importを区別。動的呼出しは解決済みとして捏造しない。

## 受け入れ条件

- [x] 保存済みコミットのTS/TSX/JS/JSXから実際のimport/call関係を生成する。実コード、tsconfig、pluginsを実行しない。.env/.env.*、symlink/submodule/未追跡変更は読まない。本文/秘密値/絶対Pathを送信しない。
- [x] 旧Draftは既存挙動を維持。新Graphはserverで検証し、MapとEvidenceへatomicに保存。親子関係とコード関係の検証を混同しない。
- [x] 登録済みMapへ管理者が明示的に解析を要求でき、最新Binding・Root/Versionを再確認する。Viewer/Member、越境、古い結果を拒否。解析だけで未承認の変更を確定しない。
- [x] Webのコードグラフは真のimport/callを名前で表示する。動的call等の限界を表示。実awop-demo結果を保存・確定して表示する工程は今回の利用者依頼内。
- [x] Unit/transport/専用awop_test永続化・認可・競合、型検査/Lint、実画面、配布・Installed実装の接続を確認する。

## 対象外

全言語解析、実行時call保証、AIでの推測、変更履歴の意味再設計、Commit・Push・PR。Appleへの新配布物送信は具体的生成物を準備した後に別途許可を得る。

## 検証

固定Git fixture、alias/type-only/local/external/dynamic/parse error/env exclusion、再起動再送のGraph保持。旧GraphなしDraft、新Graph・外部/関数node、拒否ケース、同一commit再解析fence、DB atomicity。標準配布物検証とローカル運用接続。
