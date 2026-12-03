# parity-artifact-runner-retry-composition 実行Summary

- Task: parity-artifact-runner-retry-composition
- Worker: slot-2
- Attempt: 8bfcd775-ae52-4b8d-b9b2-1c4cc50ad5b7
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-30T15:02:33.220Z

## 実行結果

成果物送信について、旧84ab9b8と配布f25d5bcはいずれも、再接続後に自動配送する耐久キューを備えていない。旧版は送信呼び出し内の限定再試行とインスタンス内レシートを持つ。配布版もインスタンス内レシートと限定再試行を持つが、調査範囲内ではInstalledArtifactを通常起動から生成・呼び出す経路は見つからなかった。

## 変更Path

- なし

## 検証

- git rev-parse、git ls-tree、git grep、git show（指定コミットと指定read_scope）: 両コミットの現物と呼び出し参照を読み取り専用で照合。テストは実行していない。Gitは一時キャッシュを作成できない警告を出したが、対象の読み取りコマンドは結果を返した。

## Findings

- 報告（未検証）: 観測・旧版の起動経路: 84ab9b8のsrc/runtime/main.ts:1434、:1525からinstalled serviceに入り、src/runtime/remote-cancel-production-host.ts:2004で既定Task構成を作成する。同ファイル:818でArtifactSecretCompositionAdapterを生成し、:821-829でtransport sessionに渡す。src/transport/transport-session.ts:738、:756が明示的なsendArtifact呼び出しからcompositionに到達する。ただしsrc全体の参照検索では、通常運転のproducerからsession.sendArtifactを呼ぶ箇所は見つからず、テストからの明示的な呼び出しは存在する（tests/unit/awop-05-11-c2-task-transport.test.ts:849）。
- 報告（未検証）: 観測・旧版の別経路: src/artifacts/artifact-secret-composition.ts:324-331、:379-415はPreview向けscanAndSendと直接sendArtifactをretryへ委譲する。src/artifacts/artifact-preview-share.ts:913のPreview境界はテストで組み立てられるが、src内にその生成呼び出しは見つからなかった。retryのsendCandidateとrescanAndSendも公開されるが、src内の外部呼び出しは見つからなかった。
- 報告（未検証）: 観測・旧版の寿命と再試行: src/artifacts/artifact-secret-send-retry.ts:92-98の完了・不確実状態はfactory内のMapであり、そのcompositionインスタンスの寿命に限られる。:175-207は完了を再利用し、不確実な送信をブロックする。:429-457とsrc/artifacts/artifact-secret-send-retry-support.ts:21-26では同一呼び出し内の再試行は既定最大3回で、配送不明またはsession無効化時は停止する。未送信の再試行には再度の呼び出しが必要であり、常に手動で再送可能という意味ではない。
- 報告（未検証）: 観測・旧版の再接続: src/transport/transport-session.ts:468-548のconnectはsessionを更新するが成果物を配送しない。src/runtime/main.ts:747-755の再接続後処理はfinalizer結果の再生等で、成果物の再配送を呼ばない。tests/unit/awop-05-11-c2-task-transport.test.ts:892-904では再接続後にテストが明示的にsendArtifactを再呼び出しし、送信前失敗のみ再送し、配送不明は拒否される。
- 報告（未検証）: 観測・配布版の寿命: f25d5bcのcrates/awop-runner/src/runtime/installed_artifact.rs:134-146はscanner、quarantine、ReceiptHistoryをInstalledArtifactのフィールドとして新規作成する。crates/awop-runner/src/artifacts/send.rs:61-70の履歴はHashMapで、当該インスタンスが保持される間のみ存在し、再生成・プロセス再起動を越える永続化は確認できない。再接続を越えて残るかは同一インスタンスを保持する呼び出し元次第だが、その実運用の所有者は確認できない。
- 報告（未検証）: 観測・配布版の全呼び出し経路: crates/awop-runner/src/runtime.rs:18はモジュールを宣言する。installed_artifact.rs:151-176のshare_automaticから:182-244のfactory、:249-282のautomatic_with_sender、:286-338のshare、send.rs:170のsend_confirmedへ到達する。指定されたRustソースとテストの参照検索ではInstalledArtifact::newはinstalled_artifact.rs:498、:671のテストのみ、share_automaticの実呼び出しは見つからず、send_confirmedの製品側呼び出しはinstalled_artifact.rs:323のみだった。
- 報告（未検証）: 観測・配布版の再送判定: send.rs:80-110は同一identityのSent、Pending、NotSentを区別し、:209-249はPendingを観測して未送信が確定した場合だけ再送、NotSentは呼び出し中に最大3回試行する。実transportのcrates/awop-runner/src/transport/artifact.rs:155-159は観測結果を常にUnknownとするため、応答喪失後に同じインスタンスで再呼び出ししても自動的に再送しない。:183-190は明確な未送信と配送不明を区別する。
- 報告（未検証）: 提案: 移植差分の判定では、再接続後の耐久配送を旧版の既存動作として扱わず、両版の送信境界の呼び出し有無、同一インスタンス内の重複抑止、配送不明時の停止、限定再試行を個別に照合する。

## Follow-up

- なし
