# AWOP-09-19-C19-R16: Member/Viewerの解析進捗閲覧回帰修正

- 状態：DONE
- 優先度：P1
- 見積もり：2人日
- 対応要件：requirements/08-maps.md 13.7、requirements/09-interface-and-artifacts.md 14.3、R6-C/R6-W
- 対応AC：構成閲覧者の詳細進捗、非管理者のmutation禁止、既存認可・Identity fence
- 依存：AWOP-09-19-C19-R14、AWOP-09-19-C19-R15（DONE）

## 目的

構成閲覧可能なMember/Viewerも選択Repositoryの段階・時刻・途絶警告を読めるようにし、Control Plane #136/Web #41のP1を解消する。

## 判定と固定読取契約

GET baseline-analysisのAdmin setupとWeb useAnalysisOptionsのAdmin限定自体は維持する。安全な進捗だけを既存GET maps?view=repositoryのrepositoryView.progressへ追加する。PROJECT_VIEW認可を継承する。新endpoint/Protocol版/権限/DB Schemaは追加しない。

progressはnull、または既存R6 DTOのanalysisBindingId/state/phase/issuedAt/startedAt/lastReportedAt/expiresAt/failureCodeのみ。stateはQUEUED/RUNNING/PUBLISHING/DRAFT_REVIEW/FAILED/EXPIRED、phaseはRESOLVING/ANALYZING/PUBLISHING/FAILED/null、時刻はISO。Runner候補、owner、Session/Credential、開始可否、秘密/絶対Pathは含めない。対象Project/選択Repository/current commit/Map Version/Restore Generationに整合した最新Bindingだけを反映し、単なるACTIVEを実解析中の根拠にしない。失敗・期限切れ・Draft/Currentを既存R6と同じ意味にする。

C/Wはこの固定DTOにより並行開始可能。既存optionalなrepositoryViewを維持し、旧DTOにprogressがない場合はnull扱いで安全に読む。WebはNonAdminの進捗をmapsから取得し、Admin専用options/Runner Availabilityを読まない。進行中の選択Repositoryだけ約5秒で更新し、ページ移動/選択変更の古い応答を拒否する。

## 受け入れ条件

- [x] Member/Viewerの詳細進捗閲覧とPROJECT_VIEW拒否/Project越境/Repository選択/Version/Generation fenceを確認し、Admin setup・開始/確定・本人Runnerの境界を保持する。
- [x] WebでMember/Viewerの段階/開始・最終報告時刻/60秒途絶を表示し、選択対象だけの5秒取得・遅延応答拒否・dismiss維持・非自動mutationを確認する。
- [x] 元PRの限定差分を受入れCommit/Push、最新CIと必要DB Gateが成功し、ローカルの修正重複を除外して他Sourceを保持する。

## 対象外

Protocol/Runner変更、Scope/Context3/Impact Analysis追加Source、開始権限変更、Viewer mutation、他利用者Runner候補/本人情報の公開、署名配布/再起動、Merge/Force Push、GitHubコメント投稿。Workerは実装/局所検証のみ、Coordinatorが回収/受入/Commit/Push/DB Gateを行う。

## 統合受入状況

Cの局所22件と専用隔離PostgreSQL2件、Wの対象95件/型検査/compile/Lintを受入。両者のrepositoryView.progressは同じ固定8項目DTOで接続し、Admin候補/本人Runner/開始mutationを公開しない。通常/SessionのC/Wへ限定反映し、それぞれ0852b357/544e00fbへ基準更新、修正Pathの未Commit重複なしと他Sourceのbyte保全を確認。保全記録はacceptance-artifacts/AWOP-09-19-C19-R16/local-reflection。Web最新Head CIはSUCCESS。Control Planeの0852b357の通常checkとCritical database gatesはSUCCESS。

Cの実serializer→Wの実parserの6状態（QUEUED/RUNNING/PUBLISHING/DRAFT_REVIEW/FAILED/EXPIRED）は全件成功。追加compile/Unitの反復は行わず、最新Head CIを全体回帰の正本とする。

## Coordinator最終受入

C/Wの固定progress DTO、Member/Viewerの詳細read・5秒poll・60秒staleとAdmin専用情報/mutation分離を受入。Cの局所22件と専用隔離DB2件、Wの95件、実serializer→実parserの6状態を確認。最新C Head 0852b357のcheck/Critical database gatesとW Head 544e00fbのcheckはすべてSUCCESS。両Repositoryの通常/Sessionへ限定反映してPR Commitを基準にし、修正Pathの未Commit重複なしと追加Sourceのbyte保全を確認した。Merge/Force Push、再起動/署名配布、実Browser操作、外部AI会話は行わない。実Browserの目視は未確認として保持する。
