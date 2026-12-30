#!/data/data/com.termux/files/usr/bin/bash
source ~/portfolio-ia/venv/bin/activate

cd ~/portfolio-ia/09-code-auditor && nohup python app.py > ~/srv_5000.log 2>&1 &
cd ~/portfolio-ia/08-sigma-generator && nohup python app.py > ~/srv_5001.log 2>&1 &
cd ~/portfolio-ia/10-ai-firewall && nohup python app.py > ~/srv_5002.log 2>&1 &
cd ~/portfolio-ia/06-anti-phishing && nohup python app.py > ~/srv_5003.log 2>&1 &
cd ~/portfolio-ia/03-redteam-llm && nohup python app.py > ~/srv_5004.log 2>&1 &
cd ~/portfolio-ia/07-reversing-lab && nohup python app.py > ~/srv_5005.log 2>&1 &
cd ~/portfolio-ia/00-dashboard && nohup python app.py > ~/srv_5006.log 2>&1 &
cd ~/portfolio-ia/00-comercial && nohup python app.py > ~/srv_5007.log 2>&1 &
cd ~/portfolio-ia/11-web-scanner && nohup python app.py > ~/srv_5008.log 2>&1 &
cd ~/portfolio-ia/12-recon-web && nohup python app.py > ~/srv_5009.log 2>&1 &
cd ~/portfolio-ia/13-dir-fuzz && nohup python app.py > ~/srv_5010.log 2>&1 &
cd ~/portfolio-ia/14-vuln-scan && nohup python app.py > ~/srv_5011.log 2>&1 &
cd ~/portfolio-ia/15-webpro-dashboard && nohup python app.py > ~/srv_5012.log 2>&1 &

sleep 4
echo "Servidores iniciados:"
for p in 5000 5001 5002 5003 5004 5005 5006 5007 5008 5009 5010 5011 5012; do
  echo -n "Puerto $p: "
  curl -s -o /dev/null -w "%{http_code}\n" http://127.0.0.1:$p || echo "off"
done
