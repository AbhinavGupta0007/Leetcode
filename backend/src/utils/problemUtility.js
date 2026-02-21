const axios = require('axios');


const getLanguageById = (lang)=>{

    const language = {
        "c++":54,
        "java":62,
        "javascript":63
    }


    return language[lang.toLowerCase()];
}


const JUDGE0_BASE_URL = process.env.JUDGE0_BASE_URL || 'https://judge0-ce.p.rapidapi.com';
const JUDGE0_PROVIDER = (process.env.JUDGE0_PROVIDER || 'rapidapi').toLowerCase();
const JUDGE0_RAPIDAPI_KEY = process.env.JUDGE0_RAPIDAPI_KEY;
const JUDGE0_RAPIDAPI_HOST = process.env.JUDGE0_RAPIDAPI_HOST || 'judge0-ce.p.rapidapi.com';
const JUDGE0_POLL_INTERVAL_MS = Number(process.env.JUDGE0_POLL_INTERVAL_MS || 1200);
const JUDGE0_MAX_POLL_ATTEMPTS = Number(process.env.JUDGE0_MAX_POLL_ATTEMPTS || 25);

const getJudge0Headers = ()=>{
  const headers = {
    'Content-Type': 'application/json'
  };

  if(JUDGE0_PROVIDER === 'rapidapi'){
    if(!JUDGE0_RAPIDAPI_KEY){
      throw new Error("Judge0 key missing. Set JUDGE0_RAPIDAPI_KEY in .env");
    }

    headers['x-rapidapi-key'] = JUDGE0_RAPIDAPI_KEY;
    headers['x-rapidapi-host'] = JUDGE0_RAPIDAPI_HOST;
  }

  return headers;
}

const buildJudge0Error = (error)=>{
  const status = error?.response?.status;
  const dataMessage =
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.response?.data;

  if(status === 429){
    return new Error("Judge0 quota exceeded (HTTP 429). Add a fresh key or use self-hosted Judge0.");
  }

  return new Error(`Judge0 request failed${status ? ` (HTTP ${status})` : ''}: ${dataMessage || error.message}`);
}

const submitBatch = async (submissions)=>{
  const options = {
    method: 'POST',
    url: `${JUDGE0_BASE_URL}/submissions/batch`,
    params: {
      base64_encoded: 'false'
    },
    headers: getJudge0Headers(),
    data: {
      submissions
    }
  };

  try {
    const response = await axios.request(options);
    return response.data;
  } catch (error) {
    throw buildJudge0Error(error);
  }
};


const waiting = async(timer)=>{
  return new Promise((resolve)=>{
    setTimeout(resolve, timer);
  });
}

// ["db54881d-bcf5-4c7b-a2e3-d33fe7e25de7","ecc52a9b-ea80-4a00-ad50-4ab6cc3bb2a1","1b35ec3b-5776-48ef-b646-d5522bdeb2cc"]

const submitToken = async(resultToken)=>{

const options = {
    method: 'GET',
    url: `${JUDGE0_BASE_URL}/submissions/batch`,
    params: {
      tokens: resultToken.join(","),
      base64_encoded: 'false',
      fields: '*'
    },
    headers: getJudge0Headers()
  };

 let attempts = 0;
 while(attempts < JUDGE0_MAX_POLL_ATTEMPTS){
  attempts += 1;

  let result;
  try {
    const response = await axios.request(options);
    result = response.data;
  } catch (error) {
    throw buildJudge0Error(error);
  }

  const IsResultObtained = result?.submissions?.every((r)=>r.status_id>2);

  if(IsResultObtained)
    return result.submissions;

  
  await waiting(JUDGE0_POLL_INTERVAL_MS);
}

 throw new Error("Judge0 timeout: result not ready within polling limit.");


}


module.exports = {getLanguageById,submitBatch,submitToken};








// 

