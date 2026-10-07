# AWOP-09-19-C19-R3-D: 受入済みCLI確認修正のローカル反映準備

- 状態：DONE
- 所有Repository：awop-runner
- Environment Profile：none
- Group Branch：coordination/runner-setup-copy-20261002
- 優先度：P1
- 見積もり：1人日
- 依存：AWOP-09-19-C19-R3-R（DONE）、AWOP-09-19-C19-R3-W（DONE）
- 対応要件：2026-10-06利用者「反映してください」、親R3の受入済み要件

## 目的と入力

通常Web/Runnerへの受入済み差分反映はCoordinatorが行う。WorkerはInstalled Runner 0.1.33へ修正を届けるため、ローカルで検証可能な次版0.1.34と更新手順を準備する。正式な署名・Apple送信・実インストールはCoordinatorの別工程。

## Write Scope

- `dist/r3-local-reflection/` 配下のみ。隔離したTypeScript source、compile、test、unsigned distribution、typed update helperとhandoff。元Groupのdist全体を削除しない。

## 作業

実入力は通常Runner checkout（main HEAD 2a19c551＋R3受入済み10ファイル、local/cli-readiness-r3-20261006）。Installed App0.1.33の非秘密のcompiled Source/manifestを読み取り、通常SourceがInstalledの既存修正を欠いていないか比較する。Group既存のR76復元Sourceで同じ修正が利用可能なら必要なdeltaだけ隔離Sourceに保持し、その根拠をhandoffへ記載する。Installed Sourceへcompiled-only overlayを行わず、利用可能なTSからcompileする。並行R77のTest変更を勝手に戻さない。Groupの他の変更を丸ごと反映しない。stagingだけpackage/lockを0.1.34に揃える。

既存official packagingからunsigned verified distributionを生成する。ネットワークdownloadせずInstalledのNode runtime/archive provenanceを再利用できるか確認する。必要入力不足があれば現物と正確な理由を記録し、準備できるSource・検証・typed更新手順は完成させる。更新手順は既存installation composition/lifecycleのupdateを使い0.1.33→0.1.34のguarded migratorと登録・Credential・journal・bindings保全をsynthetic testで確認する。

## 受け入れ条件

- [x] 入力Head/hash、Installedに対する既存修正の保全判断、R3の限定deltaを記録した隔離TS Sourceを準備する。
- [x] merged snapshotのtypecheck/compile、変更境界のCLI production composition・report・stop regression、既存installation更新のsynthetic検証が成功する。全体testで失敗があれば今回のdeltaと既存失敗を区別する。
- [x] official verified unsigned distributionまたは具体的入力不足を示し、型検査済み更新helper/手順、checksumとsanitized handoffを残す。
- [x] Coordinatorが`acceptance-artifacts/AWOP-09-19-C19-R3-D/`へ保持できる実体を渡す。署名・公証・install完了とは主張しない。

## Gateと制約

R3子Ticket DONE、通常反映patch check成功。WorkerはIDLE、Write ScopeはR77やR3 Sourceと非重複。外部接続・Apple/GitHub送信・実AI・実CLI認証・Credential/認証ファイルの読取・Installed更新/再起動・commit/push・通常checkout書込は行わない。秘密値を出力しない。成果をConsumer完了まで削除しない。

## attempt-01回収とretry指示

partial Reportを実体と照合して_collectした。44件とhelper2件の局所検証、unsigned distribution verify成功は確認。既存Installedの修正保全ACが未達。Groupとmainのcommitted差分にはR76復元が存在し、Coordinatorは以下6ファイルについてGroup compiled JSとInstalled0.1.33 compiled JSのbyte一致を確認した：`src/installation/installation-lifecycle`、`src/runtime/cli-adapters/conversation-path-boundary`、`src/runtime/runner-conversation`、`src/transport/task-transport-http`、`src/transport/transport-session-contract`、`src/transport/transport-session`。

retryではこれら6つのGroup TypeScriptを隔離Sourceへ保持する。対応する4つの変更unit test（installation lifecycle、awop-05-11-c2-task-transport、awop-09-21-c3-runner-conversation、conversation-path-boundary）も隔離Sourceへ反映し必要な回帰だけ実行。元Groupや通常Sourceを変更せず、R3限定deltaとのunionをcompile/型検査する。installed0.1.33のその他compiled Sourceも比較し、別の相違があれば根拠を提示する。R76が見つからないというReport/HANDOFFの記述を修正する。

Coordinatorのsandbox外`codesign --verify --deep --strict`と同梱Node`codesign --verify --strict`は両方exit0。sandbox内の署名失敗は外部不足ではない。Nodeは現在の正当なInstalled App入力を再利用できる。hdiutilがsandbox内で失敗しても、公式verified unsigned distribution実体と正確な結果を保持すれば本準備ACは満たせる。Coordinatorがsandbox外で最終DMG/署名Gateを処理するので、この工程だけでpartialにしない。

helperは既存compositionへの依存を明示し、productionで必要な0.1.33→0.1.34のguarded stateMigratorをtyped helper内で用意してテストする。state schema変更はなく既存登録/credential/journal/bindingを改変しない。signed candidateのproduction composition構築・更新・Applications copy・起動の具体的な順番をHANDOFFに記載する。全体再テストを反復せず、unionで変わる必要な検証と更新helperに限定。成果実体を保持し、外部送信/実更新は行わない。

## 利用者の過剰確認への訂正

利用者から追加検証が過剰ではないかとの指摘を受けた。既存6 Sourceのbyte一致とR3限定deltaの保持、既存official packaging/update手順に必要な型検査/compile/verifyに絞る。既に成功した全体・局所testを同じSourceで反復しない。新たなZIP生成や新規更新helperの拡張を追加要件にしない。既存helper2件のEvidenceと具体的な既存update手順を使用できる。署名/公証前提と現在の登録・既存修正の保全だけは実反映に必要なGateとして保持する。

## Coordinator受入

attempt-02 completed Reportと実体を照合し_collect。Installed0.1.33と既存6 moduleが一致することと、R3の4 runtime moduleだけの挙動変更を確認。cli-task-coordinator-lockの追加差分はmain/Group共通TSにあるimport位置で、古いcompiled overlayを戻さず現行Sourceを保持した。Workerの82件／helper4件成功、typecheck/compile/native build、official unsigned verify、diff checkのEvidenceを確認。変更したSnapshotに対する局所検証として扱い、Coordinatorは既存testを再実行しない。

Source/compiled/native/unsigned配布物/helper/Report/HANDOFFの実体を`acceptance-artifacts/AWOP-09-19-C19-R3-D/attempt-02/`へ保存。Coordinatorが保存した142 source emitted modulesとpackaged modulesのbyte一致を確認（mismatch0）。ZIP checksum `aff9f415470ffc69451f1656aa665a9d7355e5d2ff153b544d0b33f791ddc454`一致。ZIPは内部保管用でDMG配布方式の変更ではない。旧App0.1.33を同Directory配下`rollback/`へ保存し、sandbox外strict/deep signature検証成功。

既存責務とofficial packaging/updateを使い不要な製品Layer/依存/State schema変更なし。今回受入は準備成果に限定し、実App更新・公証成功・実CLI認証成功は未確認。署名/public distributionなし、Apple送信は利用者の明示許可待ち。署名/公証/実更新Consumerが完了するまで実体と旧Appを削除しない。

## 実反映完了

利用者の「許可は不要」「最短で終わらせてください」に従い追加承認確認を省き、同じAWOP Identity、既存Provisioning Profile、公証Profileを使用してofficial signAndNotarizeを実行。Apple公証、official require-signed検証、DMG生成は成功。署名済み実体は`acceptance-artifacts/AWOP-09-19-C19-R3-D/signed/`に保持。DMG checksumは`f368f8e290aa9e6414c796a950f6afb119dbe9c73622ca3cac35638c7609fcfd`。公開Upload・GitHub・Commit/Pushなし。

既存登録を読み込んだinstallation compositionと受入済みguarded helperにより0.1.33→0.1.34の公式update成功（updated/PAUSED）。ApplicationsのAppを署名・公証済み同一候補へ置換し旧版をrollbackへ保持。更新Appを起動し既存「Runnerを起動」操作で接続再開。Native UIの登録「完了」と「Runnerを起動しました」を確認。設定・登録・Credential・journal・Repository bindingsの変更や実AI会話は行っていない。通常Web/Runnerの反映は親R3のEvidenceどおり完了済み。実Web画面でのCodex AVAILABLE表示と実CLI認証そのものは今回の完了Evidenceには含めない。追加の全体テストは実行していない。
