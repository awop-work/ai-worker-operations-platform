# AWOP-09-19-C19-R1-D2: 初期分析設定の統合受入

- 状態：DONE
- 優先度：P1
- 見積もり：1人日
- 所有Repository：spec
- Environment Profile：none
- Group Branch：coordination/runner-setup-copy-20261002
- 対応要件・AC：親R1
- 依存：D0とD1のSource・契約・局所Evidence

## 目的

API・Webの実差分と必須検証を照合し、利用中のローカル開発環境へ安全に反映できる成果として受け入れる。

## Write Scope

- `implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-19-C19-R1*.md`
- `implementation-tasks/09-interface-and-artifacts/README.md`
- `implementation-tasks/EXECUTION_ORDER.md`
- `acceptance-artifacts/project-analysis-setup/`

## 受け入れ条件

- [x] D0 dedicated DB suiteをguard・環境・対象を確認して実行し、登録commit保存、選択scope、認可・session否定系、開始時の再検証を確認する。開発DBをResetしない。
- [x] D1 interactionとexact D0 responseの結合を確認する。外部実AI／実GitHub照会をsynthetic成功と混同しない。
- [x] 認可・排他・commit外部読取の変更を実装担当以外が独立レビューし、必要な指摘を修正する。
- [x] inherited dirtyと他Ticketの変更を保護したincremental patchでローカル利用Sourceへ反映し、関連checkを実行する。起動中のmake devへ重複serverを起動しない。
- [x] 成果物とchecksumを永続ローカル `acceptance-artifacts/project-analysis-setup/` に保持し、親ACを確認した項目だけチェックする。
- [x] 必須未確認があればIN_PROGRESSを維持し、今回のTicket・実装・検証・残る配布／外部確認を正確に報告する。

## 対象外

無許可のCommit／Push／公開、GitHub／OpenAI接続、Runner再登録・初期分析の開始、既存Repositoryへの一括書込み。

## 最終受入

通常のAPI／Web Sourceへ反映し、型検査、API unit72件、Web29件、専用PostgreSQL lifecycleを確認した。Commit／Pushなし。外部通信・実ブラウザ未確認と既存commit未保存の条件を含むEvidenceは `acceptance-artifacts/project-analysis-setup/acceptance.md` を参照する。
