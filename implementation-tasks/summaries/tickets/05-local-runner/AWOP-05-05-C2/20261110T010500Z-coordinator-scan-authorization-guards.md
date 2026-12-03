# Secret Scanner再認可の条件整理

- 発行時のScanner権限と再発行後の照合、二つの権限証明の同一性判定を、Queue、Project／Repository、Task／Execution、世代の順に整理した。発行元が保持する権限証明と、非同期の世代再確認は維持した。
- Queue、Scanner再送、Scanner連携の関連Unit 111件が変更前後とも成功した。対象を含むTypeScript検査と差分形式検査が成功し、反映したソースは検証した候補に一致した。
- 実ソケットや実環境の確認は最終一括検証に残る。
