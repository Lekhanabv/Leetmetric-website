document.addEventListener("DOMContentLoaded",function(){
    const searchButton=document.getElementById("search-btn");
    const usernameInput=document.getElementById("user-input");
    const statsContainer=document.querySelector(".stats-container");
    const easyLabel=document.getElementById("easy-label");
    const mediumLabel=document.getElementById("medium-label");
    const hardLabel=document.getElementById("hard-label");
    const easyProgress=document.querySelector(".easy-progress");
    const mediumProgress=document.querySelector(".medium-progress");
    const hardProgress=document.querySelector(".hard-progress");
    const cardStatsContainer=document.querySelector(".stats-card");

    function validateUsername(username){
        if(username.trim() === ""){
            alert("Username should not be empty");
            return false;
        }
        const regex = /^[a-zA-Z0-9_-]{1,15}$/;
        const isMatching = regex.test(username);
        if(!isMatching){
            alert("Invalid Username");
        }
        return isMatching;
    }

    async function fetchUserDetails(username){
        try{
            searchButton.textContent = "Searching...";
            searchButton.disabled = true;
            const proxyurl = "https://cors-anywhere.herokuapp.com/";
            const targeturl = `https://leetcode.com/graphql`;
            // depending on CORS restrictions you may need a proxy service
            // https://cors-anywhere.herokuapp.com requires you to visit the site
            // and click "Request temporary access" before using it in development.
            
            const myheaders = new Headers();
            myheaders.append("content-type", "application/json");
            const graphql = JSON.stringify({
                query: "\n    query getUserProfile($username: String!) {\n allQuestionsCount {\n difficulty\n count\n }\n matchedUser(username: $username) {\n username\n submitStatsGlobal {\n acSubmissionNum {\n difficulty\n count\n submissions\n }\n totalSubmissionNum {\n difficulty\n count\n submissions\n }\n }\n }\n}\n    ",
                variables: { "username": `${username}`}
            });
            const requestOptions = {
                method: "POST",
                headers: myheaders,
                body: graphql,
                redirect: "follow"
            };
            const response = await fetch(proxyurl + targeturl, requestOptions);
            if(!response.ok){
                throw new Error("Unable to fetch user details");
            }
            const parsedData = await response.json();
            console.log("Logging data:", parsedData);
            displayUserData(parsedData);
        }catch(error){
            console.error("fetchUserDetails error", error);
            // show a message to the user; keep the circles intact so they know an error occurred
            statsContainer.innerHTML = `<p>Error loading data: ${error.message}</p>`;
        }finally{
            searchButton.textContent = "Search";
            searchButton.disabled = false;
        }
    }

    function updateProgress(solved, total, label, circle){
        const progressDegree = (solved/total)*100;
        circle.style.setProperty("--progress-degree",`${progressDegree}%`);
        label.textContent = `${solved}/${total}`;
    }

    function displayUserData(parsedData){
        // sanity check structure to avoid undefined access
        if(!parsedData || !parsedData.data){
            console.error('displayUserData: missing data property', parsedData);
            statsContainer.innerHTML = '<p>Unexpected response format</p>';
            return;
        }

        const { allQuestionsCount, matchedUser } = parsedData.data;
        if(!allQuestionsCount || allQuestionsCount.length < 4){
            console.error('displayUserData: allQuestionsCount missing or incomplete', allQuestionsCount);
            statsContainer.innerHTML = '<p>Unable to read question counts</p>';
            return;
        }
        // LeetCode response uses submitStatsGlobal instead of submitStats
        if(!matchedUser || !matchedUser.submitStatsGlobal || !matchedUser.submitStatsGlobal.acSubmissionNum){
            console.error('displayUserData: matchedUser stats missing', matchedUser);
            statsContainer.innerHTML = '<p>User not found or no stats available</p>';
            return;
        }

        const totalQues = allQuestionsCount[0].count;
        const totalEasyQues = allQuestionsCount[1].count;
        const totalMediumQues = allQuestionsCount[2].count;
        const totalHardQues = allQuestionsCount[3].count;
        
        const ac = matchedUser.submitStatsGlobal.acSubmissionNum;
        if(!Array.isArray(ac) || ac.length < 4){
            console.error('displayUserData: unexpected acSubmissionNum', ac);
            statsContainer.innerHTML = '<p>Unable to read submission stats</p>';
            return;
        }
        const solvedTotalQues = ac[0].count;
        const solvedTotalEasyQues = ac[1].count;
        const solvedTotalMediumQues = ac[2].count;
        const solvedTotalHardQues = ac[3].count;
    
        updateProgress(solvedTotalEasyQues, totalEasyQues, easyLabel, easyProgress);
        updateProgress(solvedTotalMediumQues, totalMediumQues, mediumLabel, mediumProgress);
        updateProgress(solvedTotalHardQues, totalHardQues, hardLabel, hardProgress);

        // build card data and render to the cardStatsContainer
        let cardData = [];
        if(matchedUser.submitStatsGlobal.totalSubmissionNum && matchedUser.submitStatsGlobal.totalSubmissionNum.length >= 3){
            const tsn = matchedUser.submitStatsGlobal.totalSubmissionNum;
            cardData = [
                { label: "Overall Submissions- ", value: tsn[0].submissions, type: "overall" },
                { label: "Overall Easy Submissions- ", value: tsn[0].submissions, type: "easy" },
                { label: "Overall Medium Submissions- ", value: tsn[1].submissions, type: "medium" },
                { label: "Overall Hard Submissions- ", value: tsn[2].submissions, type: "hard" }
            ];
        } else {
            console.warn('displayUserData: totalSubmissionNum missing or incomplete', matchedUser.submitStatsGlobal.totalSubmissionNum);
            cardData = [{ label: "Submissions", value: "N/A", type: "overall" }];
        }
        console.log("Card Data:", cardData);
        cardStatsContainer.innerHTML = cardData
            .map(d => `<div class="card-item ${d.type}"><span>${d.label}</span><span>${d.value}</span></div>`)
            .join('');
    }

    searchButton.addEventListener("click", function(){
        const username = usernameInput.value;
        if(validateUsername(username)){
            fetchUserDetails(username)
                .catch(err => console.error("unhandled fetch error", err));
        }
    });
});         